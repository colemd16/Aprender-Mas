import SwiftUI

// The first minute: what you speak, where you're from, what you want to learn.
struct WelcomeScreen: View {
    @Environment(AppModel.self) private var app
    @State private var step = 0
    @State private var native = Tongue.current
    @State private var country: String?
    @State private var learn: Lang?
    @State private var busy = false
    @State private var problem: String?

    private var courses: [Me.Course] { app.me?.courses.filter { $0.from == native } ?? [] }

    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            HStack(spacing: 6) {
                ForEach(0..<3) { i in Capsule().fill(i <= step ? Color.accentFill : Color.accentFill.opacity(0.16)).frame(height: 6) }
            }
            .animation(.spring, value: step)
            .padding(.horizontal, 24)

            Group {
                switch step {
                case 0: speaks
                case 1: from
                default: learns
                }
            }
            .transition(.asymmetric(insertion: .move(edge: .trailing).combined(with: .opacity), removal: .move(edge: .leading).combined(with: .opacity)))
            .frame(maxHeight: .infinity, alignment: .top)

            if let problem { Complaint(problem).padding(.horizontal, 24) }
            HStack(spacing: 12) {
                if step > 0 { RoundButton(symbol: "chevron.left", label: tr("Back", "Atrás")) { go(step - 1) } }
                Button(step == 2 ? tr("Start learning", "Empezar") : tr("Next", "Siguiente")) { step == 2 ? start() : go(step + 1) }
                    .buttonStyle(.press(.primary, wide: true))
                    .disabled(busy || (step == 1 && country == nil) || (step == 2 && learn == nil))
            }
            .padding(.horizontal, 24)
        }
        .padding(.vertical, 20)
        .onAppear { country = app.me?.country; native = app.me?.nativeLanguage ?? native }
    }

    private func go(_ to: Int) { withAnimation(.smooth(duration: 0.4)) { step = to } }

    private var speaks: some View {
        VStack(alignment: .leading, spacing: 14) {
            BigQuestion(title: tr("I speak…", "Hablo…"), hint: tr("Morph explains everything in your language.", "Morph te explica todo en tu idioma."))
            ForEach(Lang.allCases, id: \.self) { lang in
                LanguageCard(lang: lang, picked: native == lang) {
                    native = lang
                    learn = nil
                    Tongue.current = lang
                }
            }
        }
        .padding(.horizontal, 24)
    }

    private var from: some View {
        VStack(alignment: .leading, spacing: 14) {
            BigQuestion(title: tr("Where are you from?", "¿De dónde eres?"), hint: tr("Your flag goes on your profile.", "Tu bandera aparece en tu perfil.")).padding(.horizontal, 24)
            CountryList(all: app.me?.countries ?? [], suggested: app.me?.suggestedCountries[native.rawValue] ?? [], picked: country) { country = $0 }
        }
    }

    private var learns: some View {
        VStack(alignment: .leading, spacing: 14) {
            BigQuestion(title: tr("What do you want to learn?", "¿Qué quieres aprender?"), hint: tr("You can add more later in Settings.", "Puedes agregar más después en Ajustes."))
            ForEach(courses, id: \.id) { course in
                LanguageCard(lang: course.to, picked: learn == course.to, soon: !course.available) { learn = course.to }
            }
        }
        .padding(.horizontal, 24)
    }

    private func start() {
        guard let learn else { return }
        busy = true
        problem = nil
        Task {
            defer { busy = false }
            do { try await app.change(.init(change: "start", native: native.rawValue, country: country, learn: learn.rawValue)) }
            catch { withAnimation { problem = error.text }; Haptics.shared.play(HapticScore.failed) }
        }
    }
}

struct BigQuestion: View {
    let title: String
    let hint: String
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.word(.largeTitle)).foregroundStyle(Color.ink).accessibilityAddTraits(.isHeader)
            Text(hint).foregroundStyle(Color.inkMuted)
        }
        .fixedSize(horizontal: false, vertical: true)
    }
}

struct LanguageCard: View {
    let lang: Lang
    let picked: Bool
    var soon = false
    var detail: String?
    let pick: () -> Void

    var body: some View {
        Button {
            guard !soon else { return Haptics.shared.play(HapticScore.denied) }
            Haptics.shared.play(HapticScore.on)
            withAnimation(.snappy) { pick() }
        } label: {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(lang.hello).font(.word(.title)).foregroundStyle(picked ? Color.accentText : .ink)
                    Text(soon ? tr("Coming soon", "Muy pronto") : detail ?? lang.name).font(.subheadline).foregroundStyle(Color.inkMuted)
                }
                Spacer()
                Tick(on: picked)
            }
            .panel()
            .overlay { RoundedRectangle(cornerRadius: 24, style: .continuous).strokeBorder(picked ? Color.accentFill : .clear, lineWidth: 2) }
            .opacity(soon ? 0.55 : 1)
        }
        .buttonStyle(.card)
        .accessibilityAddTraits(picked ? .isSelected : [])
    }
}

struct Tick: View {
    let on: Bool
    var body: some View {
        Image(systemName: on ? "checkmark.circle.fill" : "circle")
            .font(.system(size: 25, weight: .semibold))
            .foregroundStyle(on ? Color.accentFill : Color.ink.opacity(0.2))
            .contentTransition(.symbolEffect(.replace))
    }
}

struct CountryList: View {
    let all: [String]
    let suggested: [String]
    let picked: String?
    let pick: (String) -> Void
    @State private var search = ""

    private var found: [String] {
        let named = all.map { ($0, Country.name($0)) }.sorted { $0.1.localizedCompare($1.1) == .orderedAscending }
        let q = MorphScore.fold(search.trimmingCharacters(in: .whitespaces))
        return named.filter { q.isEmpty || MorphScore.fold($0.1).contains(q) }.map(\.0)
    }

    var body: some View {
        VStack(spacing: 10) {
            HStack {
                Image(systemName: "magnifyingglass").foregroundStyle(Color.inkMuted)
                TextField(tr("Find your country", "Busca tu país"), text: $search, prompt: Text(tr("Find your country", "Busca tu país")).foregroundStyle(Color.inkMuted)).accessibilityLabel(tr("Find your country", "Busca tu país")).autocorrectionDisabled()
            }
            .padding(.horizontal, 16)
            .frame(minHeight: 46)
            .background(Color.panel.opacity(0.85), in: .capsule)
            .padding(.horizontal, 24)

            List {
                if search.isEmpty, !suggested.isEmpty {
                    Section(tr("Suggested", "Sugeridos")) { ForEach(suggested, id: \.self, content: row) }
                }
                Section(search.isEmpty ? tr("All countries", "Todos los países") : "") { ForEach(found, id: \.self, content: row) }
                if found.isEmpty { Text(tr("No country matches “\(search)”.", "Ningún país coincide con “\(search)”.")).foregroundStyle(Color.inkMuted).listRowBackground(Color.clear) }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .scrollDismissesKeyboard(.immediately)
        }
    }

    private func row(_ code: String) -> some View {
        Button {
            Haptics.shared.play(HapticScore.on)
            pick(code)
        } label: {
            HStack(spacing: 12) {
                Text(Country.flag(code)).font(.title2)
                Text(Country.name(code)).foregroundStyle(Color.ink)
                Spacer()
                if picked == code { Image(systemName: "checkmark").fontWeight(.bold).foregroundStyle(Color.accentText) }
            }
        }
    }
}
