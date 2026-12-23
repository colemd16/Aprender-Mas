import CoreHaptics
import Foundation
import UIKit

// Plays the beats in `HapticScore` on the phone's Taptic Engine.
@MainActor
final class Haptics {
    static let shared = Haptics()

    enum Strength: String, CaseIterable, Identifiable {
        case off, subtle, full
        var id: String { rawValue }
        var scale: Double { self == .off ? 0 : self == .subtle ? 0.55 : 1 }
    }

    private static let key = "haptics"
    var strength: Strength {
        didSet {
            UserDefaults.standard.set(strength.rawValue, forKey: Self.key)
            if strength == .off { stopHeartbeat() }
        }
    }

    private let supported = CHHapticEngine.capabilitiesForHardware().supportsHaptics
    private var engine: CHHapticEngine?
    private var current: CHHapticPatternPlayer? // the long pattern playing now, if any
    private var heart: CHHapticAdvancedPatternPlayer?
    private var heartTask: Task<Void, Never>?
    private var lastWord = Date.distantPast

    private init() {
        strength = Strength(rawValue: UserDefaults.standard.string(forKey: Self.key) ?? "") ?? .full
        guard supported else { return }
        // The engine is lost whenever the app leaves the screen; it's rebuilt on the next beat.
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.sleep() }
        }
    }

    // Spinning the engine up takes a moment, so screens about to need it ask ahead.
    func warmUp() { _ = ready() }

    func play(_ beats: [Beat]) { _ = start(beats) }

    // Plays a pattern that a later one may cut short (a correction, when Next is pressed mid-word).
    func perform(_ beats: [Beat]) {
        hush()
        current = start(beats)
    }

    func hush() {
        try? current?.stop(atTime: CHHapticTimeImmediate)
        current = nil
    }

    // MARK: Being checked

    // Quick answers come back before the first beat; only a real wait is felt.
    func startHeartbeat() {
        stopHeartbeat()
        guard strength != .off, supported else { return }
        heartTask = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(320))
            guard !Task.isCancelled, let self, let engine = self.ready() else { return }
            do {
                let player = try engine.makeAdvancedPlayer(with: self.pattern(HapticScore.heartbeat))
                player.loopEnabled = true
                player.loopEnd = HapticScore.heartbeatLength
                try player.start(atTime: CHHapticTimeImmediate)
                self.heart = player
            } catch {}
        }
    }

    func stopHeartbeat() {
        heartTask?.cancel()
        heartTask = nil
        try? heart?.stop(atTime: CHHapticTimeImmediate)
        heart = nil
    }

    // Text streaming in: a light tick per word, never a buzz.
    func word() {
        guard Date.now.timeIntervalSince(lastWord) > 0.075 else { return }
        lastWord = .now
        play(HapticScore.word)
    }

    // MARK: Engine

    private func ready() -> CHHapticEngine? {
        guard supported, strength != .off else { return nil }
        if engine == nil {
            engine = try? CHHapticEngine()
            engine?.playsHapticsOnly = true
            engine?.isAutoShutdownEnabled = true
            engine?.resetHandler = { [weak self] in
                Task { @MainActor in self?.sleep() }
            }
        }
        do { try engine?.start() } catch { engine = nil }
        return engine
    }

    private func sleep() {
        stopHeartbeat()
        current = nil
        engine?.stop()
        engine = nil
    }

    private func start(_ beats: [Beat]) -> CHHapticPatternPlayer? {
        guard !beats.isEmpty, let engine = ready() else { return nil }
        do {
            let player = try engine.makePlayer(with: pattern(beats))
            try player.start(atTime: CHHapticTimeImmediate)
            return player
        } catch {
            return nil
        }
    }

    private func pattern(_ beats: [Beat]) throws -> CHHapticPattern {
        let scale = strength.scale
        let events = beats.map { b -> CHHapticEvent in
            var parameters = [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, b.intensity * scale))),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: Float(min(1, b.sharpness))),
            ]
            guard b.duration > 0 else {
                return CHHapticEvent(eventType: .hapticTransient, parameters: parameters, relativeTime: b.time)
            }
            if b.fades {
                parameters.append(CHHapticEventParameter(parameterID: .sustained, value: 0))
                parameters.append(CHHapticEventParameter(parameterID: .decayTime, value: Float(b.duration)))
            }
            return CHHapticEvent(eventType: .hapticContinuous, parameters: parameters, relativeTime: b.time, duration: b.duration)
        }
        return try CHHapticPattern(events: events, parameters: [])
    }
}
