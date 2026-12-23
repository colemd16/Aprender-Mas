import AVFoundation
import Speech
import SwiftUI

// Says a word out loud, in the language being learned.
@MainActor
final class Voice {
    static let shared = Voice()
    private let synthesizer = AVSpeechSynthesizer()

    func say(_ text: String, in language: String) {
        synthesizer.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: Self.known(language))
        utterance.rate = 0.44
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: .duckOthers)
        synthesizer.speak(utterance)
    }

    // The web asks for Latin American Spanish as es-419, which iOS's voices call es-MX.
    static func known(_ code: String) -> String { code == "es-419" ? "es-MX" : code }
}

// Listens to an answer and writes it down as it's said.
@MainActor @Observable
final class Listener {
    private(set) var listening = false
    private(set) var starting = false // asked to, but not hearing anything yet
    private(set) var level: CGFloat = 0 // how loud, 0…1
    private(set) var problem: String?

    @ObservationIgnored private let engine = AVAudioEngine()
    @ObservationIgnored private var request: SFSpeechAudioBufferRecognitionRequest?
    @ObservationIgnored private var task: SFSpeechRecognitionTask?
    @ObservationIgnored private var attempt = 0 // goes up with every start and stop, so a start that's been overtaken knows

    func toggle(language: String, heard: @escaping (String) -> Void) {
        if listening || starting { return stop() }
        attempt += 1
        starting = true
        Task { [attempt] in await start(attempt, language, heard) }
    }

    func stop() {
        attempt += 1
        starting = false
        guard listening else { return }
        listening = false
        letGo()
        Haptics.shared.play(HapticScore.off)
    }

    // Gives the microphone back, however far starting got.
    private func letGo() {
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        task?.finish()
        request = nil
        task = nil
        level = 0
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func start(_ mine: Int, _ language: String, _ heard: @escaping (String) -> Void) async {
        guard attempt == mine else { return }
        problem = nil
        let allowed = await Self.allowed()
        // Stopped while the phone was asking. Nothing below waits, so nothing can get in between.
        guard attempt == mine else { return }
        starting = false
        guard allowed else {
            problem = tr("Allow the microphone and speech recognition for Morph in the Settings app.", "Permite el micrófono y el reconocimiento de voz para Morph en Ajustes del iPhone.")
            return Haptics.shared.play(HapticScore.failed)
        }
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: language)) ?? SFSpeechRecognizer(locale: Locale(identifier: Voice.known(language))), recognizer.isAvailable else {
            problem = tr("Speech isn't available right now.", "El dictado no está disponible ahora.")
            return Haptics.shared.play(HapticScore.failed)
        }
        do {
            let audio = AVAudioSession.sharedInstance()
            try audio.setCategory(.playAndRecord, mode: .measurement, options: [.duckOthers, .defaultToSpeaker])
            // Without this the phone goes numb while the microphone is on.
            try audio.setAllowHapticsAndSystemSoundsDuringRecording(true)
            try audio.setActive(true, options: .notifyOthersOnDeactivation)

            let request = SFSpeechAudioBufferRecognitionRequest()
            request.shouldReportPartialResults = true
            request.addsPunctuation = false
            self.request = request
            let input = engine.inputNode
            Self.tap(input, request) { [weak self] loudness in
                Task { @MainActor in if self?.listening == true { self?.level = loudness } }
            }
            engine.prepare()
            try engine.start()
            listening = true
            Haptics.shared.play(HapticScore.on)
            task = Self.recognize(recognizer, request) { [weak self] text, finished in
                Task { @MainActor in
                    guard let self, self.request === request else { return }
                    if let text { heard(text) }
                    if finished { self.stop() }
                }
            }
        } catch {
            letGo()
            problem = tr("Couldn't start listening.", "No se pudo empezar a escuchar.")
            Haptics.shared.play(HapticScore.failed)
        }
    }

    // These call back on audio and speech threads, so they're kept off the main actor.
    nonisolated private static func tap(_ input: AVAudioInputNode, _ request: SFSpeechAudioBufferRecognitionRequest, loudness: @escaping @Sendable (CGFloat) -> Void) {
        input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in
            request.append(buffer)
            guard let samples = buffer.floatChannelData?[0], buffer.frameLength > 0 else { return }
            var sum: Float = 0
            for i in 0..<Int(buffer.frameLength) { sum += samples[i] * samples[i] }
            loudness(CGFloat(min(1, (sum / Float(buffer.frameLength)).squareRoot() * 12)))
        }
    }

    nonisolated private static func recognize(_ recognizer: SFSpeechRecognizer, _ request: SFSpeechAudioBufferRecognitionRequest, heard: @escaping @Sendable (String?, Bool) -> Void) -> SFSpeechRecognitionTask {
        recognizer.recognitionTask(with: request) { result, error in
            heard(result?.bestTranscription.formattedString, error != nil || result?.isFinal == true)
        }
    }

    nonisolated private static func allowed() async -> Bool {
        let speech = await withCheckedContinuation { done in SFSpeechRecognizer.requestAuthorization { done.resume(returning: $0 == .authorized) } }
        guard speech else { return false }
        return await AVAudioApplication.requestRecordPermission()
    }
}
