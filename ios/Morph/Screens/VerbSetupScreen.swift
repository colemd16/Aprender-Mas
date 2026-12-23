import SwiftUI

// Setting up a verb practice, one question at a time: which verbs, which tenses, how far.
// It opens on the last one set up, so doing it again is three taps.
struct VerbSetupScreen: View {
    let initial: ChallengeSetup?
    let startAt: Int
    @Environment(AppModel.self) private var app
    @State private var step = 0
    @State private var forward = true
    @State private var picked: Set<String> = []
    @State private var tenses: Set<String> = []
    @State private var goal: Int?
    @State private var set = VerbSet.common
    @State private var search = ""
    @State private var ready = false
    @State private var guide: CourseInfo.Tense?

    private var verbs: [VerbItem] { app.verbs.value?.verbs ?? [] }
    private var maxForGoal: Int { app.course?.rules.goalMaxVerbs ?? 10 }
    private var goalAllowed: Bool { !picked.isEmpty && picked.count <= maxForGoal }

    var body: some View {
        ZStack {
            Backdrop()
            if ready { form }
            else if let error = app.verbs.error { Trouble(message: error, retry: prepare).padding(24) }
            else { Dripping() }
        }
        .task { await prepare() }
        .sheet(item: $guide) { TenseSheet(tense: $0) }
    }

    private func prepare() async {
        guard !ready else { return }
        if app.verbs.value == nil { await app.load(\.verbs, "/api/v1/verbs") }
        guard app.verbs.value != nil, let course = app.course else { return }
        let last = app.lastSetup()
        let known = Set(verbs.map(\.infinitive))
        // What the way in brings, else the last practice's, else a default.
        let from = initial?.verbs?.isEmpty == false || initial?.set != nil ? initial : last
        if let group = from?.set.flatMap(VerbSet.init) { picked = Set(verbs.filter(group.has).map(\.infinitive)) }
        else { picked = Set(from?.verbs ?? []).intersection(known) }
        let chosen = [initial?.tenses, last?.tenses, course.taught].compactMap(\.self).first { !$0.isEmpty }
        tenses = Set(chosen ?? [course.defaultTense])
        goal = initial?.goal ?? last?.goal
        step = picked.isEmpty ? 0 : startAt
        ready = true
    }

    private var form: some View {
        VStack(spacing: 0) {
            HStack(spacing: 14) {
                RoundButton(symbol: step == 0 ? "xmark" : "chevron.left", label: step == 0 ? tr("Close", "Cerrar") : tr("Back", "Atrás")) {
                    if step == 0 { app.cover = nil } else { go(step - 1) }
                }
                HStack(spacing: 6) { ForEach(0..<3) { i in Capsule().fill(i <= step ? Color.tangerine : Color.tangerine.opacity(0.18)).frame(height: 6) } }
                Text("\(step + 1)/3").font(.count).foregroundStyle(Color.inkMuted)
            }
            .padding(.horizontal, 14).padding(.vertical, 6)

            Group {
                switch step {
                case 0: pickVerbs
                case 1: pickTenses
                default: pickGoal
                }
            }
            .transition(.push(from: forward ? .trailing : .leading))
        }
        .safeAreaInset(edge: .bottom) {
            HStack(spacing: 14) {
                Text(status).font(.word(.subheadline, .bold)).foregroundStyle(Color.inkSoft).lineLimit(1).contentTransition(.numericText()).frame(maxWidth: .infinity, alignment: .leading)
                Button(step == 2 ? tr("Start", "Empezar") : tr("Next", "Siguiente")) { step == 2 ? start() : go(step + 1) }
                    .buttonStyle(.press(.tangerine))
                    .disabled(step == 0 ? picked.isEmpty : tenses.isEmpty)
            }
            .padding(.leading, 22).padding([.trailing, .vertical], 8)
            .glass(in: .capsule)
            .padding(.horizontal, 14).padding(.bottom, 6)
        }
    }

    private var status: String {
        switch step {
        case 0: picked.isEmpty ? tr("No verbs yet", "Ningún verbo todavía") : Words.verbs(picked.count)
        case 1: tenses.isEmpty ? tr("No tenses yet", "Ningún tiempo todavía") : Words.tenses(tenses.count)
        default: goalLevel.map { tr("Goal: \(Words.level($0.name))", "Meta: \(Words.level($0.name))") } ?? tr("Open practice", "Práctica libre")
        }
    }

    private var goalLevel: VerbLevel? { goalAllowed ? app.course?.rules.verbLevels.first { $0.at == goal } : nil }

    private func go(_ to: Int) {
        forward = to > step
        withAnimation(.smooth(duration: 0.4)) { step = to }
    }

    private func toggle(_ here: inout Set<String>, _ item: String) {
        let removing = here.contains(item)
        if removing { here.remove(item) } else { here.insert(item) }
        Haptics.shared.play(removing ? HapticScore.off : HapticScore.on)
    }

    // MARK: Which verbs?

    private var pickVerbs: some View {
        let shown = verbs.filter { search.isEmpty ? set.has($0) : true }.matching(search)
        let allPicked = !shown.isEmpty && shown.allSatisfy { picked.contains($0.infinitive) }
        return ScrollView {
            LazyVStack(alignment: .leading, spacing: 8) {
                BigQuestion(title: tr("Which verbs?", "¿Qué verbos?"), hint: tr("Pick as many as you like.", "Elige todos los que quieras."))
                HStack {
                    Image(systemName: "magnifyingglass").foregroundStyle(Color.inkMuted)
                    TextField(tr("Find a verb", "Buscar un verbo"), text: $search, prompt: Text(app.course?.searchExample ?? "").foregroundStyle(Color.inkMuted)).accessibilityLabel(tr("Find a verb", "Buscar un verbo")).autocorrectionDisabled().textInputAutocapitalization(.never)
                    if !search.isEmpty { Button { search = "" } label: { Image(systemName: "xmark.circle.fill").foregroundStyle(Color.inkMuted) }.accessibilityLabel(tr("Clear", "Borrar")) }
                }
                .padding(.horizontal, 16).frame(minHeight: 48).background(Color.panel.opacity(0.85), in: .capsule).padding(.top, 8)
                if search.isEmpty { SetPicker(set: $set, among: VerbSet.allCases.filter { s in verbs.contains(where: s.has) }).padding(.horizontal, -20) }
                HStack {
                    Button(allPicked ? tr("Unselect all", "Quitar todos") : tr("Select \(shown.count)", "Elegir \(shown.count)")) {
                        Haptics.shared.play(allPicked ? HapticScore.off : HapticScore.levelUp)
                        let names = shown.map(\.infinitive)
                        withAnimation(.snappy) { if allPicked { picked.subtract(names) } else { picked.formUnion(names) } }
                    }
                    .disabled(shown.isEmpty)
                    Spacer()
                    if !picked.isEmpty { Button(tr("Clear", "Borrar")) { Haptics.shared.play(HapticScore.off); withAnimation(.snappy) { picked = [] } } }
                }
                .font(.word(.subheadline, .bold)).foregroundStyle(Color.accentText).padding(.vertical, 6)
                ForEach(shown) { verb in
                    PickRow(title: verb.infinitive, detail: verb.gloss, on: picked.contains(verb.infinitive)) { toggle(&picked, verb.infinitive) }
                }
            }
            .padding(20)
        }
        .scrollDismissesKeyboard(.immediately)
    }

    // MARK: Which tenses?

    private var pickTenses: some View {
        let course = app.course
        let taught = Set(course?.taught ?? []), all = Set(course?.tenses.map(\.id) ?? [])
        return ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                BigQuestion(title: tr("Which tenses?", "¿Qué tiempos?"), hint: tr("Tenses you've learned in the journey are marked.", "Los tiempos que ya aprendiste en la ruta están marcados."))
                HStack(spacing: 8) {
                    if !taught.isEmpty { quick(tr("What I've learned", "Lo que ya aprendí"), taught) }
                    quick(tr("All tenses", "Todos los tiempos"), all)
                }
                .padding(.vertical, 6)
                ForEach(course?.groups ?? [], id: \.title) { group in
                    Eyebrow(group.title).foregroundStyle(Color.inkMuted).padding(.top, 10)
                    ForEach(group.tenses.compactMap { course?.tense($0) }) { tense in
                        PickRow(title: tense.name, detail: tense.targetName, on: tenses.contains(tense.id), badge: taught.contains(tense.id), info: { guide = tense }) { toggle(&tenses, tense.id) }
                    }
                }
            }
            .padding(20)
        }
    }

    private func quick(_ name: String, _ these: Set<String>) -> some View {
        Button {
            Haptics.shared.play(HapticScore.levelUp)
            withAnimation(.snappy) { tenses = these }
        } label: { Pill(color: tenses == these ? .accentText : .ink) { Text(name) } }
            .buttonStyle(.card)
    }

    // MARK: How far?

    private var pickGoal: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                BigQuestion(title: tr("How far?", "¿Hasta dónde?"), hint: tr("Keep it open, or practice until you reach a level.", "Práctica libre, o hasta llegar a un nivel."))
                PickRow(title: tr("Open practice", "Práctica libre"), detail: tr("A steady mix, weakest first, for as long as you like.", "Una mezcla constante, lo más flojo primero, todo el tiempo que quieras."), on: goalLevel == nil) {
                    Haptics.shared.play(HapticScore.on)
                    withAnimation(.snappy) { goal = nil }
                }
                .padding(.top, 8)
                Eyebrow(tr("Reach a goal", "Llegar a una meta")).foregroundStyle(Color.inkMuted).padding(.top, 10)
                if goalAllowed {
                    ForEach(Array((app.course?.rules.verbLevels ?? []).enumerated()), id: \.element) { i, level in
                        PickRow(title: Words.level(level.name), detail: tr("\(level.at) right in every tense", "\(level.at) aciertos en cada tiempo"), on: goalLevel == level) {
                            // Higher goals hit harder.
                            Haptics.shared.play(HapticScore.run(i * 2 + 1))
                            withAnimation(.snappy) { goal = level.at }
                        }
                    }
                } else {
                    Text(tr("Goals work with up to \(maxForGoal) verbs, and you've picked \(picked.count).", "Las metas funcionan con hasta \(maxForGoal) verbos, y elegiste \(picked.count).")).foregroundStyle(Color.inkMuted)
                }
            }
            .padding(20)
        }
    }

    private func start() {
        // A whole big group goes as its name, not hundreds of verbs.
        let group = picked.count > maxForGoal ? VerbSet.allCases.first { Set(verbs.filter($0.has).map(\.infinitive)) == picked } : nil
        let setup = ChallengeSetup(
            verbs: group == nil ? verbs.map(\.infinitive).filter(picked.contains) : nil,
            set: group?.rawValue,
            tenses: app.course?.tenses.map(\.id).filter(tenses.contains) ?? [],
            goal: goalLevel?.at
        )
        app.remember(setup)
        app.cover = .challenge(setup)
    }
}

private struct PickRow: View {
    let title: String
    let detail: String
    let on: Bool
    var badge = false
    var info: (() -> Void)?
    let pick: () -> Void

    var body: some View {
        HStack(spacing: 10) {
            Button { withAnimation(.snappy) { pick() } } label: {
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 1) {
                        HStack(spacing: 6) {
                            Text(title).font(.word(.title3, .bold)).foregroundStyle(on ? Color.accentText : .ink)
                            if badge { Image(systemName: "graduationcap.fill").font(.caption).foregroundStyle(Color.right).accessibilityLabel(tr("Learned", "Aprendido")) }
                        }
                        Text(detail).font(.subheadline).foregroundStyle(Color.inkMuted).multilineTextAlignment(.leading)
                    }
                    Spacer(minLength: 8)
                    Tick(on: on)
                }
                .contentShape(.rect)
            }
            .buttonStyle(.card)
            .accessibilityAddTraits(on ? .isSelected : [])
            if let info {
                Button(action: info) { Image(systemName: "info.circle").font(.title3).foregroundStyle(Color.inkMuted).frame(width: 40, height: 40) }
                    .buttonStyle(.soft)
                    .accessibilityLabel(tr("About \(title)", "Sobre \(title)"))
            }
        }
        .panel(18, padding: 13)
        .overlay { RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(on ? Color.accentFill.opacity(0.7) : .clear, lineWidth: 1.5) }
    }
}
