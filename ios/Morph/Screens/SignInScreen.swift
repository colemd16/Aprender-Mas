import SwiftUI

struct SignInScreen: View {
    @Environment(AppModel.self) private var app
    @State private var email = ""
    @State private var password = ""
    @State private var problem: String?
    @State private var mistakes = 0
    @State private var busy = false
    @FocusState private var focus: Field?
    private enum Field { case email, password }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                Mark(size: 64).padding(.top, 48)
                VStack(alignment: .leading, spacing: 10) {
                    WordToy(words: Tongue.current == .en ? ["hablo", "hablé", "hablaba", "habría hablado"] : ["speak", "spoke", "spoken", "have spoken"], size: 44)
                        .frame(minHeight: 60, alignment: .bottomLeading)
                    Text(tr(
                        "Grammar for real fluency. Every tense, every person, typed or spoken.",
                        "Gramática para hablar con soltura. Cada tiempo, cada persona: escrito o hablado."
                    ))
                    .font(.title3)
                    .foregroundStyle(Color.inkSoft)
                }

                VStack(spacing: 12) {
                    field(.email) {
                        TextField(tr("Email", "Correo"), text: $email, prompt: Text(tr("Email", "Correo")).foregroundStyle(Color.inkMuted))
                            .accessibilityLabel(tr("Email", "Correo"))
                            .keyboardType(.emailAddress)
                            .textContentType(.username)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .submitLabel(.next)
                            .onSubmit { focus = .password }
                    }
                    field(.password) {
                        SecureField(tr("Password", "Contraseña"), text: $password, prompt: Text(tr("Password", "Contraseña")).foregroundStyle(Color.inkMuted))
                            .accessibilityLabel(tr("Password", "Contraseña"))
                            .textContentType(.password)
                            .submitLabel(.go)
                            .onSubmit(signIn)
                    }
                    if let problem { Complaint(problem) }
                    Button(action: signIn) {
                        if busy { ProgressView().tint(.white) } else { Text(tr("Sign in", "Iniciar sesión")) }
                    }
                    .buttonStyle(.press(.primary, wide: true))
                    .disabled(busy)
                    .padding(.top, 6)
                }
                .shake(mistakes)

                Text(tr("Private app. Accounts are created by invitation.", "App privada: las cuentas se crean por invitación."))
                    .font(.footnote)
                    .foregroundStyle(Color.inkMuted)
            }
            .padding(24)
            .frame(maxWidth: 480)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
        .onChange(of: focus) { _, new in if new != nil { Haptics.shared.play(HapticScore.tick) } }
        .safeAreaInset(edge: .top, alignment: .trailing) {
            // The learner's own language, before there's a profile to say it.
            Button(Tongue.current == .en ? "Español" : "English") { app.speak(Tongue.current == .en ? .es : .en) }
                .font(.system(.subheadline, design: .rounded, weight: .semibold))
                .buttonStyle(.soft)
                .padding(.horizontal, 24)
                .frame(maxWidth: .infinity, alignment: .trailing)
        }
    }

    private func field(_ which: Field, @ViewBuilder _ input: () -> some View) -> some View {
        input()
            .font(.body)
            .focused($focus, equals: which)
            .padding(.horizontal, 18)
            .frame(minHeight: 54)
            .background(Color.panel.opacity(0.85), in: .rect(cornerRadius: 18, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .strokeBorder(focus == which ? Color.accentFill : Color.ink.opacity(0.1), lineWidth: focus == which ? 2 : 1)
            }
            .animation(.snappy, value: focus)
            .contentShape(.rect)
            .onTapGesture { focus = which }
    }

    private func signIn() {
        guard !busy else { return }
        let address = email.trimmingCharacters(in: .whitespaces)
        guard !address.isEmpty, !password.isEmpty else {
            return complain(tr("Enter your email and password.", "Escribe tu correo y tu contraseña."))
        }
        busy = true
        Haptics.shared.startHeartbeat()
        Task {
            defer { busy = false; Haptics.shared.stopHeartbeat() }
            do {
                try await API.shared.signIn(email: address, password: password)
                focus = nil
                try await app.reload()
            } catch {
                complain(error.text)
            }
        }
    }

    private func complain(_ text: String) {
        withAnimation { problem = text }
        mistakes += 1
        Haptics.shared.play(HapticScore.failed)
    }
}
