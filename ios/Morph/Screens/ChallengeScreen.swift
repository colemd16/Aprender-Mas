import SwiftUI

// The verb challenge: rapid-fire cards, one form each, as long as you like.
@MainActor @Observable
final class ChallengeModel {
    enum Phase: Equatable { case preparing, broken(String), answering, checking, right, wrong }
    struct Toast: Equatable { let text: String; let big: Bool; let id = UUID() }

    private static let autoNext = Duration.milliseconds(650) // a right answer moves on by itself after this long
    private static let refillAt = 5 // fetch more cards when this few are left

    let setup: ChallengeSetup
    private(set) var phase = Phase.preparing
    private(set) var queue: [VerbCard] = []
    private(set) var index = 0
    private(set) var goal: Goal?
    private(set) var finished = false
    private(set) var feedback: VerbFeedback?
    private(set) var problem: String?
    private(set) var mistakes = 0
    private(set) var right = 0
    private(set) var answered = 0
    private(set) var run = 0
    private(set) var toast: Toast?
    private(set) var last: (card: VerbCard, form: String)?
    var input = ""
    var paused = false // a sheet is open: don't move on underneath it

    private var counts: [String: Int] = [:]
    @ObservationIgnored private var options = JSONValue.null
    @ObservationIgnored private var fetching = false
    @ObservationIgnored private var waiting = false // asked for the next card before it came
    @ObservationIgnored private var moveOn: Task<Void, Never>?
    @ObservationIgnored private let onError: (Error) -> Void

    init(setup: ChallengeSetup, onError: @escaping (Error) -> Void) {
        self.setup = setup
        self.onError = onError
    }

    var card: VerbCard? { queue.indices.contains(index) ? queue[index] : nil }
    var correct: Int { card.map { counts[$0.countKey] ?? $0.correct } ?? 0 }

    func correct(_ item: Goal.Item) -> Int { counts[item.countKey] ?? item.correct }
    var reached: Int { goal.map { g in g.items.filter { correct($0) >= g.at }.count } ?? 0 }
    var goalShare: Double {
        guard let goal, !goal.items.isEmpty else { return 0 }
        return Double(goal.items.reduce(0) { $0 + min(correct($1), goal.at) }) / Double(goal.items.count * goal.at)
    }
    private var goalMet: Bool { goal.map { reached == $0.items.count } ?? false }

    func start() async {
        phase = .preparing
        do {
            let challenge: Challenge = try await API.shared.post("/api/v1/verbs/challenge", setup)
            options = challenge.options
            goal = challenge.goal
            for item in challenge.goal?.items ?? [] { counts[item.countKey] = item.correct }
            learn(challenge.cards)
            queue = challenge.cards
            finished = goalMet
            phase = .answering
        } catch where error.isCancellation {
        } catch {
            onError(error)
            phase = .broken(error.text)
        }
    }

    private func learn(_ cards: [VerbCard]) {
        for card in cards where counts[card.countKey] == nil { counts[card.countKey] = card.correct }
    }

    func submit() async {
        switch phase {
        case .right, .wrong: return advance()
        case .answering: break
        default: return
        }
        let text = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let card, !text.isEmpty else { return }
        struct Body: Encodable { let card: CardRef; let answer: String }
        phase = .checking
        problem = nil
        do {
            let res: VerbFeedback = try await API.shared.post("/api/v1/verbs/answers", Body(card: card.ref, answer: text))
            let isRight = res.verdict.isRight
            feedback = res
            last = (card, res.corrected)
            counts[card.countKey] = res.correct
            answered += 1
            right += isRight ? 1 : 0
            run = isRight ? run + 1 : 0
            // The morph plays its own haptics on a miss; a right answer is felt building with the run.
            if isRight { Haptics.shared.play(HapticScore.run(run)) } else { input = "" }
            if let level = res.verbLevelUp { celebrate(tr("\(card.infinitive) is now \(Words.level(level)) in every tense", "\(card.infinitive) ya es \(Words.level(level)) en todos los tiempos"), big: true) }
            else if let level = res.tenseLevelUp { celebrate("\(card.infinitive) · \(card.tenseName): \(Words.level(level))", big: false) }
            phase = isRight ? .right : .wrong
            if isRight, res.note == nil {
                moveOn = Task { [weak self] in
                    try? await Task.sleep(for: Self.autoNext)
                    guard !Task.isCancelled, let self, self.phase == .right, !self.paused else { return }
                    self.advance()
                }
            }
        } catch {
            onError(error)
            problem = error.text
            mistakes += 1
            Haptics.shared.play(HapticScore.failed)
            phase = .answering
        }
    }

    func advance() {
        moveOn?.cancel()
        if goalMet {
            finished = true
            feedback = nil
            phase = .answering
            return
        }
        // Skip cards for tenses that have reached the goal since they were dealt.
        var to = index + 1
        while let goal, to < queue.count, (counts[queue[to].countKey] ?? queue[to].correct) >= goal.at { to += 1 }
        guard to < queue.count else {
            waiting = true
            refill()
            return
        }
        index = to
        input = ""
        feedback = nil
        phase = .answering
        refill()
    }

    // Tops the queue up in the background, well before it runs out.
    private func refill() {
        guard !fetching, waiting || queue.count - index <= Self.refillAt else { return }
        fetching = true
        Task {
            defer { fetching = false }
            do {
                let more: MoreCards = try await API.shared.post("/api/v1/verbs/cards", CardsBody(options: options, previous: queue.last?.ref))
                learn(more.cards)
                queue += more.cards
                if waiting, !more.cards.isEmpty { waiting = false; fetching = false; advance() }
            } catch {
                onError(error)
                if waiting { waiting = false; problem = error.text }
            }
        }
    }

    private func celebrate(_ text: String, big: Bool) {
        let toast = Toast(text: text, big: big)
        self.toast = toast
        Haptics.shared.play((big ? HapticScore.celebrate : HapticScore.levelUp).shifted(by: 0.28))
        Task {
            try? await Task.sleep(for: .seconds(big ? 3.2 : 2.4))
            if self.toast == toast { self.toast = nil }
        }
    }
}

struct ChallengeScreen: View {
    let setup: ChallengeSetup
    @Environment(AppModel.self) private var app
    @State private var model: ChallengeModel?

    var body: some View {
        ZStack {
            if let model { ChallengeView(model: model) } else { Backdrop() }
        }
        .task {
            guard model == nil else { return }
            Haptics.shared.warmUp()
            let model = ChallengeModel(setup: setup) { [app] in app.handle($0) }
            self.model = model
            await model.start()
        }
    }
}

private struct ChallengeView: View {
    @Bindable var model: ChallengeModel
    @Environment(AppModel.self) private var app
    @State private var cursor: TextSelection?
    @State private var guide: CourseInfo.Tense?
    @State private var writing = false
    @FocusState private var typing: Bool

    var body: some View {
        ZStack {
            Backdrop(mood: mood)
            switch model.phase {
            case .preparing: Dripping()
            case .broken(let message): Trouble(message: message) { await model.start() }.padding(24)
            default:
                if model.finished, let goal = model.goal { GoalReached(goal: goal, setup: model.setup) } else { cards }
            }
        }
        .animation(.smooth, value: model.finished)
        .safeAreaInset(edge: .top) { bar }
        .overlay(alignment: .top) { toast }
        .sheet(item: $guide) { TenseSheet(tense: $0, meaning: model.card?.meaning) }
        .sheet(isPresented: $writing) { if let last = model.last { SentenceSheet(card: last.card, form: last.form) } }
        .onChange(of: guide != nil || writing) { _, open in
            model.paused = open
            if !open { typing = true; if model.phase == .right, model.feedback?.note == nil { model.advance() } }
        }
        .onDisappear { app.practiced() }
    }

    private var mood: Backdrop.Mood {
        switch model.phase {
        case .right: .verdict(.correct)
        case .wrong: .verdict(.incorrect)
        default: .calm
        }
    }

    private var bar: some View {
        HStack(spacing: 12) {
            RoundButton(symbol: "xmark", label: tr("End challenge", "Terminar el reto")) { app.cover = nil }
            Spacer()
            if model.run >= 3 {
                Label("\(model.run)", systemImage: "flame.fill")
                    .font(.word(17 + CGFloat(min(model.run, 10)) * 0.6))
                    .foregroundStyle(Color.tangerine)
                    .contentTransition(.numericText())
                    .symbolEffect(.bounce, value: model.run)
                    .transition(.scale.combined(with: .opacity))
                    .accessibilityLabel(tr("Run of \(model.run)", "Racha de \(model.run)"))
            }
            Text("\(model.right)/\(model.answered)").font(.count).foregroundStyle(Color.inkMuted).contentTransition(.numericText())
            RoundButton(symbol: "slider.horizontal.3", label: tr("Change verbs and tenses", "Cambiar verbos y tiempos")) { app.cover = .setup(model.setup, startAt: 0) }
        }
        .animation(.spring(duration: 0.35, bounce: 0.4), value: model.run)
        .padding(.horizontal, 14).padding(.vertical, 6)
        .afloat(.top)
    }

    @ViewBuilder private var toast: some View {
        if let toast = model.toast {
            Label(toast.text, systemImage: "star.fill")
                .font(.word(.subheadline, .bold))
                .foregroundStyle(toast.big ? .white : Color.accentText)
                .padding(.horizontal, 18).padding(.vertical, 13)
                .glass(in: .capsule, tint: toast.big ? Color(red: 0.03, green: 0.48, blue: 0.32) : nil)
                .padding(.top, 58).padding(.horizontal, 20)
                .transition(.move(edge: .top).combined(with: .scale(scale: 0.8)).combined(with: .opacity))
                .id(toast.id)
                .accessibilityAddTraits(.updatesFrequently)
        }
    }

    @ViewBuilder private var cards: some View {
        if let card = model.card {
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        if let goal = model.goal {
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text(tr("Goal: \(Words.level(goal.name))", "Meta: \(Words.level(goal.name))")).font(.word(.footnote, .bold)).foregroundStyle(Color.inkSoft)
                                    Spacer()
                                    Text(tr("\(model.reached) of \(goal.items.count) there", "\(model.reached) de \(goal.items.count) listos")).font(.count).foregroundStyle(Color.inkMuted)
                                }
                                Bar(value: model.goalShare, color: .tangerine)
                            }
                        }
                        cue(card).id(card.key).transition(.push(from: .trailing))
                        AnswerBox(
                            text: $model.input, placeholder: app.course?.voice.conjugate ?? "", label: "\(card.infinitive), \(card.tenseName), \(card.personLabel)",
                            size: 27, wraps: false, busy: model.phase == .checking,
                            sendSymbol: model.phase == .right || model.phase == .wrong ? "arrow.right" : "arrow.up",
                            canSend: model.phase == .right || model.phase == .wrong ? true : nil,
                            focused: $typing, cursor: $cursor, send: send
                        )
                        .overlay {
                            RoundedRectangle(cornerRadius: 30, style: .continuous)
                                .strokeBorder(model.phase == .right ? Color.right : model.phase == .wrong ? .wrong : .clear, lineWidth: 3)
                                .animation(.snappy(duration: 0.2), value: model.phase)
                        }
                        .shake(model.mistakes)
                        .onAppear { typing = true }
                        if let problem = model.problem { Complaint(problem) }
                        if let feedback = model.feedback {
                            VStack { result(feedback).id(card.key) }
                                .id("result")
                                // The explanation lands behind the keyboard: bring it up.
                                .onAppear { if !feedback.verdict.isRight || feedback.note != nil { withAnimation(.smooth) { scroll.scrollTo("result", anchor: .bottom) } } }
                                .onDisappear { withAnimation(.smooth) { scroll.scrollTo("cards", anchor: .top) } }
                        }
                        level(card)
                        if let last = model.last {
                            Button { writing = true } label: {
                                Label(tr("Use “\(last.form)” in a sentence", "Usa “\(last.form)” en una oración"), systemImage: "square.and.pencil").font(.word(.subheadline, .semibold)).foregroundStyle(Color.inkSoft)
                            }
                            .buttonStyle(.soft)
                        }
                    }
                    .padding(20)
                    .id("cards")
                    .animation(.smooth(duration: 0.3), value: card.key)
                }
                .scrollDismissesKeyboard(.never)
                .safeAreaInset(edge: .bottom) { if typing, app.course?.to == .es { AccentKeys(text: $model.input, cursor: $cursor) } }
            }
        } else {
            VStack(spacing: 18) {
                BigQuestion(title: tr("No cards for this challenge", "No hay tarjetas para este reto"), hint: "")
                Button(tr("Change verbs and tenses", "Cambiar verbos y tiempos")) { app.cover = .setup(model.setup, startAt: 0) }.buttonStyle(.press(.primary))
            }
            .padding(24)
        }
    }

    private func send() {
        cursor = nil
        typing = true // return would put the keyboard away, and this is meant to be quick
        Task { await model.submit() }
    }

    // What to say is the headline, in your own language: the closest thing here to speaking.
    private func cue(_ card: VerbCard) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(card.meaning.prefix(1).uppercased() + card.meaning.dropFirst()).font(.word(34)).foregroundStyle(Color.ink).fixedSize(horizontal: false, vertical: true)
            Flow {
                Pill(color: .accentText) { Text(card.infinitive) + Text("  \(card.gloss)").fontWeight(.regular) }
                if !card.personLabel.isEmpty { Pill { Text(card.personLabel) } }
                Button { guide = app.course?.tense(card.tenseId) } label: { Pill { Label(card.tenseName, systemImage: "info.circle").labelStyle(Trailing()) } }
                    .buttonStyle(.soft)
                    .accessibilityHint(tr("When it's used", "Cuándo se usa"))
            }
            if let frame = card.frame ?? Frames.pick(app.course?.tense(card.tenseId)?.guide?.frames ?? [], key: card.key).map({ Frames.fill($0, with: card.personLabel) }) {
                let parts = frame.components(separatedBy: "___")
                (Text(parts[0]) + Text(verbatim: "______").foregroundStyle(Color.tangerine) + Text(parts.dropFirst().joined())).font(.title3).foregroundStyle(Color.inkSoft)
            }
        }
    }

    private struct Trailing: LabelStyle {
        func makeBody(configuration: Configuration) -> some View { HStack(spacing: 5) { configuration.title; configuration.icon.opacity(0.6) } }
    }

    @ViewBuilder private func result(_ feedback: VerbFeedback) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            if !feedback.verdict.isRight { MorphText(stage: .morph(feedback.changes, feedback.verdict), size: 36) }
            else if feedback.note != nil { MorphText(stage: .morph(feedback.changes, feedback.verdict), size: 36, felt: false) }
            if let note = feedback.note {
                MistakeCard(mistake: Mistake(label: note.label, explanation: note.explanation, counts: !feedback.verdict.isRight)).arrives(0, after: feedback.verdict.isRight ? 0 : 0.5)
            }
            if !feedback.verdict.isRight { Text(tr("Type it once to lock it in, or press return to move on.", "Escríbelo una vez para fijarlo, o presiona intro para seguir.")).font(.footnote).foregroundStyle(Color.inkMuted) }
        }
    }

    private func level(_ card: VerbCard) -> some View {
        let levels = app.course?.rules.verbLevels ?? []
        let next = levels.next(after: model.correct)
        return VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("\(card.infinitive) · \(card.tenseName)").font(.footnote.weight(.medium)).foregroundStyle(Color.inkMuted)
                Spacer()
                Text(Words.level(levels.reached(by: model.correct)?.name) + " · " + (next.map { "\(model.correct)/\($0.at)" } ?? "\(model.correct)")).font(.count).foregroundStyle(Color.inkMuted).contentTransition(.numericText())
            }
            Bar(value: Double(model.correct) / Double(next?.at ?? max(1, model.correct)), color: .accentFill, height: 6)
        }
    }
}

private struct GoalReached: View {
    let goal: Goal
    let setup: ChallengeSetup
    @Environment(AppModel.self) private var app
    @State private var burst = 0

    private var higher: VerbLevel? { app.course?.rules.verbLevels.next(after: goal.at) }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                FillingRing(value: 1, color: .right) { Image(systemName: "star.fill").font(.system(size: 52)).foregroundStyle(Color.right) }
                    .overlay { Burst(trigger: burst) }.padding(.top, 40)
                VStack(spacing: 8) {
                    Eyebrow(tr("Goal reached", "Meta cumplida")).foregroundStyle(Color.right)
                    Text(goal.verbs.count == 1 ? tr("\(goal.verbs[0]) is \(Words.level(goal.name))", "\(goal.verbs[0]) ya es \(Words.level(goal.name))") : tr("All \(goal.verbs.count) verbs are \(Words.level(goal.name))", "Los \(goal.verbs.count) verbos ya son \(Words.level(goal.name))"))
                        .font(.word(34)).foregroundStyle(Color.ink).multilineTextAlignment(.center)
                    Text(tr("\(goal.at) or more right answers in every tense you chose. Nicely done!", "\(goal.at) o más respuestas correctas en cada tiempo que elegiste. ¡Muy bien!")).foregroundStyle(Color.inkSoft).multilineTextAlignment(.center)
                }
                VStack(spacing: 10) {
                    if let higher {
                        Button(tr("Keep going to \(Words.level(higher.name))", "Seguir hasta \(Words.level(higher.name))")) {
                            var next = setup
                            next.goal = higher.at
                            app.remember(next)
                            app.cover = .challenge(next)
                        }
                        .buttonStyle(.press(.tangerine, wide: true))
                    }
                    Button(tr("Practice something else", "Practicar otra cosa")) { app.cover = .setup(nil, startAt: 0) }.buttonStyle(.press(.quiet, wide: true))
                    Button(tr("Done", "Listo")) { app.cover = nil }.buttonStyle(.press(.quiet, wide: true))
                }
            }
            .padding(20)
        }
        .task {
            try? await Task.sleep(for: .seconds(1.3))
            guard !Task.isCancelled else { return }
            burst += 1
            Haptics.shared.play(HapticScore.celebrate)
        }
    }
}

// "Use it in a sentence": write one with the form just conjugated and get a friendly
// check, or ask for an example. Nothing here is scored or saved.
struct SentenceSheet: View {
    let card: VerbCard
    let form: String
    @Environment(AppModel.self) private var app
    @State private var text = ""
    @State private var check: SentenceResult.Check?
    @State private var missing: String?
    @State private var examples: [ExampleSentence] = []
    @State private var problem: String?
    @State private var checking = false
    @State private var thinking = false
    @State private var cursor: TextSelection?
    @FocusState private var typing: Bool

    private struct CheckBody: Encodable { let card: CardRef; let sentence: String; let anyway: Bool }
    private struct ExampleBody: Encodable { let card: CardRef; let avoid: [String] }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 2) {
                    Eyebrow(tr("Use it in a sentence", "Úsalo en una oración")).foregroundStyle(Color.inkMuted)
                    Text(form).font(.word(38)).foregroundStyle(Color.accentText)
                    Text([card.infinitive, card.tenseName, card.personLabel].filter { !$0.isEmpty }.joined(separator: " · ") + " · “\(card.meaning)”").font(.subheadline).foregroundStyle(Color.inkMuted)
                }
                if let stage {
                    VStack(alignment: .leading, spacing: 12) {
                        MorphText(stage: stage, size: 27)
                        if let check { result(check) }
                    }
                } else {
                    AnswerBox(
                        text: $text, placeholder: (app.course?.voice.writeSentence ?? "%@").replacingOccurrences(of: "%@", with: form), label: tr("Your sentence with \(form)", "Tu oración con \(form)"),
                        size: 21, focused: $typing, cursor: $cursor, send: { run(anyway: false) }
                    )
                    .onAppear { typing = true }
                    if let missing {
                        VStack(alignment: .leading, spacing: 8) {
                            Complaint(tr("I don't see “\(missing)” in your sentence.", "No veo “\(missing)” en tu oración."))
                            Button(tr("Check it anyway", "Revisarla de todos modos")) { run(anyway: true) }.font(.subheadline.weight(.semibold)).buttonStyle(.soft).foregroundStyle(Color.accentText)
                        }
                    }
                }
                if let problem { Complaint(problem) }
                ForEach(examples, id: \.self) { example in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(example.sentence).font(.word(.title3, .bold)).foregroundStyle(Color.ink)
                        Text(example.translation).foregroundStyle(Color.inkMuted)
                    }
                    .panel().arrives()
                }
                Button(action: showExample) {
                    if thinking { ProgressView() } else { Label(examples.isEmpty ? tr("Show me an example", "Muéstrame un ejemplo") : tr("Another example", "Otro ejemplo"), systemImage: "sparkles") }
                }
                .buttonStyle(.press(.quiet, wide: true))
                .disabled(thinking || checking)
            }
            .padding(22)
            .padding(.top, 12)
        }
        .safeAreaInset(edge: .bottom) { if typing, app.course?.to == .es { AccentKeys(text: $text, cursor: $cursor) } }
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
        .presentationBackground(.regularMaterial)
        .onAppear { Haptics.shared.play(HapticScore.sheetUp) }
        .onDisappear { Haptics.shared.stopHeartbeat(); Haptics.shared.play(HapticScore.sheetDown) }
    }

    private var stage: MorphText.Stage? {
        if let check { return .morph(check.changes, check.verdict == .natural ? .correct : check.verdict == .almost ? .acceptable : .incorrect) }
        return checking ? .waiting(text) : nil
    }

    @ViewBuilder private func result(_ check: SentenceResult.Check) -> some View {
        let color: Color = check.verdict == .natural ? .right : check.verdict == .almost ? .note : .wrong
        Pill(color: color) { Text(check.verdict == .natural ? tr("Makes sense ✓", "Tiene sentido ✓") : check.verdict == .almost ? tr("Almost", "Casi") : tr("Doesn't quite work", "No funciona del todo")) }
        if let translation = check.translation { Text("“\(translation)”").foregroundStyle(Color.inkMuted) }
        if let note = check.formNote { Explain(note) }
        ForEach(check.notes, id: \.self) { Explain($0) }
        Button(tr("Write another", "Escribir otra")) { withAnimation { self.check = nil; text = "" } }.font(.subheadline.weight(.semibold)).buttonStyle(.soft).foregroundStyle(Color.accentText)
    }

    private func run(anyway: Bool) {
        let sentence = String(text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(300))
        guard !sentence.isEmpty, !checking else { return }
        text = sentence
        typing = false
        checking = true
        missing = nil
        problem = nil
        Haptics.shared.play(HapticScore.send)
        Haptics.shared.startHeartbeat()
        Task {
            defer { checking = false; Haptics.shared.stopHeartbeat() }
            do {
                let result: SentenceResult = try await API.shared.post("/api/v1/verbs/sentence", CheckBody(card: card.ref, sentence: sentence, anyway: anyway))
                Haptics.shared.stopHeartbeat()
                check = result.check
                missing = result.missing
                if result.missing != nil { Haptics.shared.play(HapticScore.denied) }
            } catch { fail(error) }
        }
    }

    private func showExample() {
        thinking = true
        problem = nil
        Task {
            defer { thinking = false }
            do {
                let example: ExampleSentence = try await API.shared.post("/api/v1/verbs/example", ExampleBody(card: card.ref, avoid: examples.map(\.sentence)))
                examples.append(example)
                Haptics.shared.play(HapticScore.levelUp)
            } catch { fail(error) }
        }
    }

    private func fail(_ error: Error) {
        app.handle(error)
        problem = error.text
        Haptics.shared.play(HapticScore.failed)
    }
}
