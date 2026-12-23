import SwiftUI

// Where an answer is written: type it, or say it. Return checks it.
struct AnswerBox: View {
    @Binding var text: String
    let placeholder: String
    let label: String
    var size: CGFloat = 26
    var wraps = true
    var busy = false
    var sendSymbol = "arrow.up"
    var canSend: Bool?
    var listener: Listener?
    var toggleListening: () -> Void = {}
    @FocusState.Binding var focused: Bool
    @Binding var cursor: TextSelection?
    let send: () -> Void

    var body: some View {
        HStack(alignment: .bottom, spacing: 8) {
            TextField(label, text: $text, selection: $cursor, prompt: Text(listener?.listening == true ? listening : placeholder).font(.word(size * 0.8, .bold)).foregroundStyle(Color.inkMuted), axis: .vertical)
                .lineLimit(wraps ? nil : 1)
                .font(.word(size, .bold))
                .foregroundStyle(Color.ink)
                .focused($focused)
                .autocorrectionDisabled()
                .textInputAutocapitalization(.never)
                .submitLabel(.go)
                .accessibilityLabel(label) // the prompt would be read out instead
                .onSubmit(send)
                .padding(.vertical, 8)
                .frame(minHeight: 48)
                .onChange(of: text) { _, new in
                    // This kind of field takes return as a new line; here it means "check". (The other
                    // kind puts the keyboard away on return, and it would bounce on every card.)
                    guard new.contains(where: \.isNewline) else { return }
                    let sent = new.hasSuffix("\n")
                    text = new.split(whereSeparator: \.isNewline).joined(separator: " ")
                    if sent { send() }
                }
            if let listener {
                Button(action: toggleListening) {
                    Image(systemName: listener.listening ? "waveform" : "mic.fill")
                        .font(.system(size: 18, weight: .bold))
                        .symbolEffect(.variableColor.iterative, isActive: listener.listening)
                        .foregroundStyle(listener.listening ? .white : Color.ink)
                        .frame(width: 48, height: 48)
                        .background(listener.listening ? Color.tangerine : Color.ink.opacity(0.07), in: .circle)
                        .background { Circle().fill(Color.tangerine.opacity(listener.listening ? 0.25 : 0)).scaleEffect(1 + listener.level * 0.7).animation(.smooth(duration: 0.12), value: listener.level) }
                }
                .buttonStyle(.soft)
                .accessibilityLabel(listener.listening ? tr("Stop listening", "Dejar de escuchar") : tr("Speak your answer", "Di tu respuesta"))
            }
            Button(action: send) {
                Group {
                    if busy { ProgressView().tint(.white) } else { Image(systemName: sendSymbol).font(.system(size: 19, weight: .heavy)).contentTransition(.symbolEffect(.replace)) }
                }
                .foregroundStyle(.white)
                .frame(width: 48, height: 48)
                .background(Color.accentFill.gradient, in: .circle)
            }
            .buttonStyle(.soft)
            .disabled(busy || !(canSend ?? !text.trimmingCharacters(in: .whitespaces).isEmpty))
            .accessibilityLabel(sendSymbol == "arrow.up" ? tr("Check answer", "Revisar respuesta") : tr("Next", "Siguiente"))
        }
        .padding(.leading, 18)
        .padding([.trailing, .vertical], 8)
        .background(Color.panel.opacity(0.9), in: .rect(cornerRadius: 30, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 30, style: .continuous)
                .strokeBorder(focused ? Color.accentFill : Color.ink.opacity(0.1), lineWidth: focused ? 2 : 1)
                .animation(.snappy, value: focused)
        }
        .shadow(color: .accentFill.opacity(focused ? 0.14 : 0), radius: 18, y: 8)
    }

    @Environment(AppModel.self) private var app
    private var listening: String { app.course?.voice.listening ?? placeholder }
}

// The letters a phone keyboard makes you hold for, one tap away.
struct AccentKeys: View {
    @Binding var text: String
    @Binding var cursor: TextSelection?
    private let keys = ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"]

    var body: some View {
        HStack(spacing: 5) {
            ForEach(keys, id: \.self) { key in
                Button { type(key) } label: {
                    Text(key).font(.word(21, .bold)).foregroundStyle(Color.ink)
                        .frame(maxWidth: .infinity, minHeight: 42)
                        .background(Color.panel.opacity(0.9), in: .rect(cornerRadius: 11, style: .continuous))
                }
                .buttonStyle(KeyStyle())
            }
        }
        .padding(.horizontal, 10)
        .padding(.top, 12)
        .padding(.bottom, 6)
        .afloat()
    }

    private struct KeyStyle: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View {
            configuration.label
                .scaleEffect(configuration.isPressed ? 1.18 : 1, anchor: .bottom)
                .animation(.spring(duration: 0.18, bounce: 0.5), value: configuration.isPressed)
                .onChange(of: configuration.isPressed) { _, down in if down { Haptics.shared.play(HapticScore.key) } }
        }
    }

    private func type(_ key: String) {
        // Where the cursor is, or the end if it isn't anywhere that still exists.
        var range = text.endIndex..<text.endIndex
        if let cursor, case .selection(let selected) = cursor.indices, selected.upperBound <= text.endIndex { range = selected }
        let at = text.distance(from: text.startIndex, to: range.lowerBound)
        text.replaceSubrange(range, with: key)
        cursor = TextSelection(insertionPoint: text.index(text.startIndex, offsetBy: min(at + 1, text.count)))
    }
}
