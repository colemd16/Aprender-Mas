import SwiftUI

struct PracticeScreen: View {
    let stepId: String
    @Environment(AppModel.self) private var app
    @State private var model: PracticeModel?

    var body: some View {
        ZStack {
            if let model { PracticeView(model: model) } else { Backdrop() }
        }
        .task {
            guard model == nil else { return }
            Haptics.shared.warmUp()
            let model = PracticeModel(stepId: stepId) { [app] in app.handle($0) }
            self.model = model
            await model.start()
        }
    }
}

private struct PracticeView: View {
    @Bindable var model: PracticeModel
    @Environment(AppModel.self) private var app
    @State private var cursor: TextSelection?
    @State private var listener = Listener()
    @State private var settled = false // the word has finished changing
    @State private var leaving = false // asking whether to give up the checkpoint
    @State private var speaks = false // answered by voice last time: leave the keyboard down
    @FocusState private var typing: Bool

    var body: some View {
        ZStack {
            Backdrop(mood: mood)
            switch model.phase {
            case .preparing: Dripping()
            case .broken(let message): Trouble(message: message) { await model.start() }.padding(24)
            case .done(let summary): SummaryView(model: model, summary: summary).transition(.opacity)
            default: question
            }
        }
        .animation(.smooth(duration: 0.4), value: isDone)
        .overlay(alignment: .topLeading) {
            if case .preparing = model.phase { closer.padding(.leading, 12) } else if case .broken = model.phase { closer.padding(.leading, 12) }
        }
        .alert(tr("Leave the checkpoint?", "¿Salir de la prueba?"), isPresented: $leaving) {
            Button(tr("Keep going", "Seguir"), role: .cancel) {
                if model.phase == .answering, !speaks { typing = true }
            }
            Button(tr("Leave", "Salir"), role: .destructive) {
                Haptics.shared.play(HapticScore.sheetDown)
                app.cover = nil
            }
        } message: {
            Text(tr("If you leave now, this attempt won't count. None of your answers will be saved, and next time you'll start over from the first question.", "Si sales ahora, este intento no cuenta. No se guardará ninguna de tus respuestas y la próxima vez empezarás desde la primera pregunta."))
        }
        .onDisappear {
            listener.stop()
            model.leave()
            app.practiced()
        }
    }

    private var isDone: Bool { if case .done = model.phase { true } else { false } }

    private var mood: Backdrop.Mood {
        switch model.phase {
        case .grading: .thinking
        case .feedback(let feedback) where settled: .verdict(feedback.verdict)
        default: .calm
        }
    }

    private var closer: some View {
        RoundButton(symbol: "xmark", label: tr("End session", "Terminar sesión")) { app.cover = nil }
    }

    private var question: some View {
        VStack(spacing: 0) {
            HStack(spacing: 12) {
                RoundButton(symbol: "xmark", label: tr("End session", "Terminar sesión")) {
                    typing = false
                    if model.atStake {
                        listener.stop()
                        leaving = true
                        Haptics.shared.play(HapticScore.denied)
                    } else if model.answered == 0 { app.cover = nil } else { Task { await model.finish() } }
                }
                .disabled(model.busy)
                Bar(value: model.share)
                Text(model.counter).font(.count).foregroundStyle(Color.inkMuted).contentTransition(.numericText()).animation(.snappy, value: model.counter)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 6)

            if let item = model.item {
                ScrollViewReader { scroll in
                    ScrollView {
                        VStack(alignment: .leading, spacing: 20) {
                            PromptView(item: item, model: model).id(item.key).transition(.push(from: .trailing))
                            answerArea
                            if case .feedback(let feedback) = model.phase, settled {
                                // The page follows the tutor's answer down as it's written.
                                FeedbackView(feedback: feedback) { withAnimation(.smooth) { scroll.scrollTo(FollowUps.end, anchor: .bottom) } }.id(feedback.attemptId)
                            }
                        }
                        .padding(20)
                        .animation(.smooth(duration: 0.35), value: item.key)
                    }
                    .scrollDismissesKeyboard(.never)
                    .safeAreaInset(edge: .bottom) { footer }
                }
            } else {
                VStack(spacing: 18) {
                    BigQuestion(title: tr("Nothing to practice here right now", "No hay nada que practicar aquí por ahora"), hint: tr("There aren't any questions ready for this step yet.", "Todavía no hay preguntas listas para este paso."))
                    Button(tr("Close", "Cerrar")) { app.cover = nil }.buttonStyle(.press(.primary))
                }
                .padding(24)
                .frame(maxHeight: .infinity)
            }
        }
    }

    // One word from "being checked" through "corrected", so the letters you typed are the ones that change.
    private var word: MorphText.Stage? {
        switch model.phase {
        case .grading: .waiting(model.answer.trimmingCharacters(in: .whitespacesAndNewlines))
        case .feedback(let feedback): .morph(feedback.changes, feedback.verdict)
        default: nil
        }
    }

    @ViewBuilder private var answerArea: some View {
        if let word {
            VStack(alignment: .leading, spacing: 14) {
                MorphText(stage: word, size: 38) { withAnimation(.spring(duration: 0.45, bounce: 0.35)) { settled = true } }
                    .frame(maxWidth: .infinity, alignment: .leading)
                if case .feedback(let feedback) = model.phase, settled {
                    VerdictBadge(feedback: feedback).transition(.scale(scale: 0.6, anchor: .leading).combined(with: .opacity))
                }
            }
            .padding(.vertical, 8)
            .id(model.item?.key)
        } else if model.phase == .finishing {
            Dripping(size: 56).frame(height: 160)
        } else {
            VStack(alignment: .leading, spacing: 12) {
                AnswerBox(
                    text: $model.answer,
                    placeholder: app.course?.voice.typeHere ?? "",
                    label: tr("Your answer in \(target.inText)", "Tu respuesta en \(target.inText)"),
                    listener: listener,
                    toggleListening: {
                        typing = false
                        speaks = true
                        listener.toggle(language: app.course?.voice.speech ?? "es-MX") { model.answer = $0; model.spoken = true }
                    },
                    focused: $typing,
                    cursor: $cursor,
                    send: submit
                )
                .shake(model.mistakes)
                .onAppear { if !speaks { typing = true } }
                if let problem = model.problem ?? listener.problem { Complaint(problem) }
            }
        }
    }

    private var target: Lang { app.course?.to ?? .es }

    private func submit() {
        guard !model.busy else { return }
        listener.stop()
        // The correction gets the whole screen.
        speaks = model.spoken
        typing = false
        settled = false
        Task { await model.submit() }
    }

    @ViewBuilder private var footer: some View {
        if case .feedback(let feedback) = model.phase {
            VStack(spacing: 10) {
                if settled, let next = model.stepDone?.next {
                    Button { Task { model.leave(); app.openStep(next.id) } } label: {
                        Text(next.kind == .checkpoint ? tr("Take the checkpoint", "Hacer la prueba") : tr("Start: \(next.title)", "Empezar: \(next.title)"))
                    }
                    .buttonStyle(.press(.primary, wide: true))
                }
                Button {
                    Task {
                        await model.next()
                        cursor = nil
                        settled = false
                    }
                } label: {
                    if model.loadingMore { ProgressView() } else { Text(model.nextLabel) }
                }
                .buttonStyle(.press(model.stepDone?.next != nil ? .quiet : .dark, wide: true))
                .disabled(model.loadingMore)
            }
            .padding(.horizontal, 20)
            .padding(.top, 20)
            .padding(.bottom, 8)
            .afloat()
            .id(feedback.attemptId)
            .transition(.move(edge: .bottom).combined(with: .opacity))
        } else if model.phase == .answering, typing, target == .es {
            AccentKeys(text: $model.answer, cursor: $cursor)
        }
    }
}

private struct PromptView: View {
    let item: PracticeItem
    let model: PracticeModel
    @Environment(AppModel.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                if let p = model.progress {
                    Ring(value: p.total > 0 ? Double(p.solid) / Double(p.total) : 0, size: 18, line: 3.5)
                }
                Text(model.kind == .checkpoint ? tr("Level \(model.session?.levelId ?? 0) checkpoint", "Prueba del nivel \(model.session?.levelId ?? 0)") : model.session?.stepTitle ?? "")
                    .font(.subheadline.weight(.medium)).foregroundStyle(Color.inkMuted).lineLimit(1)
            }
            switch item.kind {
            case .form:
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.infinitive ?? "").font(.word(46)).foregroundStyle(Color.ink)
                    Text(item.gloss ?? "").font(.title3).foregroundStyle(Color.inkMuted)
                }
                Flow {
                    Pill(color: .accentText) { Text(item.person ?? "") }
                    Pill { Text(item.tense ?? "") }
                    if let example = item.tenseExample { Pill { Text(example).fontWeight(.regular) } }
                }
            case .sentence:
                Pill(color: .accentText) { Text(tr("Say it in \((app.course?.to ?? .es).inText)", "Dilo en \((app.course?.to ?? .es).inText)")) }
                Text(item.prompt ?? "").font(.system(size: 30, weight: .bold, design: .rounded)).foregroundStyle(Color.ink).fixedSize(horizontal: false, vertical: true)
                if let hints = item.hints, !hints.isEmpty {
                    Flow { ForEach(hints.sorted { $0.key < $1.key }, id: \.key) { HintChip(word: $0.key, answer: $0.value) } }
                }
            }
        }
        .accessibilityElement(children: .contain)
    }
}

// A word you might not know. Tap it and it turns into its translation.
private struct HintChip: View {
    let word: String
    let answer: String
    @State private var open = false
    @State private var opened = false // until it's been opened there's nothing to change back from

    var body: some View {
        Button { withAnimation(.smooth) { opened = true; open.toggle() } } label: {
            Pill(color: open ? .tangerine : .ink) {
                HStack(spacing: 6) {
                    MorphText(stage: .morph(CharDiff.between(open || !opened ? word : answer, open ? answer : word), nil), size: 16, felt: false, settledColor: open ? .note : .inkSoft)
                    if !open { Image(systemName: "questionmark").font(.caption2.weight(.bold)).opacity(0.5) }
                }
            }
        }
        .buttonStyle(.soft)
        .onChange(of: open) { _, now in
            Haptics.shared.perform(HapticScore.morph(MorphScore(CharDiff.between(now ? word : answer, now ? answer : word)), verdict: nil))
        }
        .accessibilityLabel(open ? "\(word): \(answer)" : tr("Hint for \(word)", "Pista para \(word)"))
    }
}

private struct VerdictBadge: View {
    let feedback: AnswerFeedback
    @Environment(AppModel.self) private var app

    var body: some View {
        Pill(color: feedback.verdict.color) {
            Label(text, systemImage: feedback.verdict == .incorrect ? "wand.and.sparkles" : "checkmark")
        }
    }

    private var text: String {
        switch feedback.verdict {
        case .correct: app.course?.voice.exact ?? tr("Correct", "Correcto")
        case .acceptable: tr("Correct · note", "Correcta · ojo")
        case .incorrect: count(max(1, feedback.errors.filter(\.counts).count), ("fix", "fixes"), ("corrección", "correcciones"))
        }
    }
}

private struct FeedbackView: View {
    let feedback: AnswerFeedback
    let grew: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if feedback.changes.contains(where: { $0.op != .same }) {
                (Text(tr("You wrote ", "Escribiste ")) + Text(feedback.answer).fontWeight(.semibold)).font(.subheadline).foregroundStyle(Color.inkMuted)
            }
            if let done = feedback.stepCompleted {
                HStack(spacing: 14) {
                    Image(systemName: "sparkles").font(.title.weight(.bold)).foregroundStyle(Color.right)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(tr("Step complete", "Paso completo")).font(.eyebrow).foregroundStyle(Color.right)
                        Text(done.title).font(.word(.title3)).foregroundStyle(Color.ink)
                    }
                }
                .panel().arrives()
                .onAppear { Haptics.shared.play(HapticScore.celebrate.shifted(by: 0.3)) }
            }
            ForEach(Array(feedback.errors.enumerated()), id: \.offset) { i, mistake in MistakeCard(mistake: mistake).arrives(i) }
            if let tip = feedback.tip {
                VStack(alignment: .leading, spacing: 6) {
                    Label(tr("Tip", "Consejo"), systemImage: "lightbulb.fill").font(.word(.subheadline, .bold)).foregroundStyle(Color.accentText)
                    Explain(tip)
                }
                .panel().arrives(feedback.errors.count)
            }
            ForEach(feedback.newlySolid, id: \.self) { skill in
                Pill(color: .right) { Label(tr("\(skill) is solid", "\(skill) ya está firme"), systemImage: "checkmark.seal.fill") }
                    .arrives(1)
                    .onAppear { if feedback.stepCompleted == nil { Haptics.shared.play(HapticScore.levelUp.shifted(by: 0.25)) } }
            }
            FollowUps(attemptId: feedback.attemptId, grew: grew).arrives(feedback.errors.count + 1)
            Color.clear.frame(height: 1).id(FollowUps.end)
        }
    }
}

struct MistakeCard: View {
    let mistake: Mistake
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                Circle().fill(mistake.counts ? Color.wrong : Color.note).frame(width: 8, height: 8)
                Text(mistake.label).font(.word(.subheadline, .bold)).foregroundStyle(mistake.counts ? Color.wrong : Color.note)
            }
            Explain(mistake.explanation)
        }
        .panel()
    }
}

// "Why not…?" The tutor's answer writes itself in, a light tick per word.
private struct FollowUps: View {
    static let end = "follow-ups-end"
    let attemptId: String
    let grew: () -> Void
    @Environment(AppModel.self) private var app
    @State private var asked: [FollowUp] = []
    @State private var question = ""
    @State private var writing: (question: String, answer: String)?
    @State private var problem: String?

    private struct Question: Encodable { let attemptId: String; let question: String }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Array(asked.enumerated()), id: \.offset) { _, item in exchange(item.question, item.answer) }
            if let writing { exchange(writing.question, writing.answer) }
            if let problem { Complaint(problem) }
            if writing == nil, asked.count < (app.course?.rules.maxFollowUps ?? 3) {
                HStack(spacing: 8) {
                    TextField(tr("Ask about this answer", "Pregunta sobre esta respuesta"), text: $question, prompt: Text(prompt).foregroundStyle(Color.inkMuted), axis: .horizontal)
                        .accessibilityLabel(tr("Ask about this answer", "Pregunta sobre esta respuesta"))
                        .submitLabel(.send)
                        .onSubmit(ask)
                        .frame(minHeight: 44)
                    Button(action: ask) { Image(systemName: "arrow.up").font(.body.weight(.heavy)).foregroundStyle(.white).frame(width: 38, height: 38).background(Color.accentFill, in: .circle) }
                        .buttonStyle(.soft)
                        .disabled(question.trimmingCharacters(in: .whitespaces).isEmpty)
                        .accessibilityLabel(tr("Ask", "Preguntar"))
                }
                .padding(.leading, 18)
                .padding(.trailing, 6)
                .padding(.vertical, 3)
                .background(Color.panel.opacity(0.78), in: .capsule)
                .overlay { Capsule().strokeBorder(Color.ink.opacity(0.08)) }
            }
        }
        .animation(.smooth, value: asked.count)
        .onChange(of: writing?.answer) { grew() }
        .onDisappear { Haptics.shared.stopHeartbeat() }
    }

    private var prompt: String {
        guard asked.isEmpty else { return tr("Ask another question…", "Haz otra pregunta…") }
        let example = app.course?.voice.askExample ?? ""
        return tr("Ask why… “why not \(example)?”", "Pregunta por qué… “¿por qué no \(example)?”")
    }

    private func exchange(_ question: String, _ answer: String) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(question).font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                .padding(.horizontal, 14).padding(.vertical, 9)
                .background(Color.accentFill, in: .rect(cornerRadius: 18, style: .continuous))
                .frame(maxWidth: .infinity, alignment: .trailing)
            if answer.isEmpty { ProgressView().padding(.leading, 4) } else { Explain(answer).textSelection(.enabled) }
        }
    }

    private func ask() {
        let text = String(question.trimmingCharacters(in: .whitespacesAndNewlines).prefix(app.course?.rules.maxQuestionLength ?? 500))
        guard !text.isEmpty, writing == nil else { return }
        question = ""
        problem = nil
        writing = (text, "")
        Haptics.shared.play(HapticScore.send)
        Haptics.shared.startHeartbeat()
        Task {
            do {
                for try await piece in try await API.shared.stream("/api/follow-up", Question(attemptId: attemptId, question: text)) {
                    if writing?.answer.isEmpty == true { Haptics.shared.stopHeartbeat() }
                    writing?.answer += piece
                    Haptics.shared.word()
                }
                if let done = writing { asked.append(FollowUp(question: done.question, answer: done.answer.trimmingCharacters(in: .whitespacesAndNewlines))) }
            } catch {
                app.handle(error)
                withAnimation { problem = error.text }
                question = text
                Haptics.shared.play(HapticScore.failed)
            }
            Haptics.shared.stopHeartbeat()
            writing = nil
        }
    }
}

private struct SummaryView: View {
    let model: PracticeModel
    let summary: SessionSummary
    @Environment(AppModel.self) private var app
    @State private var burst = 0

    private var won: Bool { summary.checkpoint?.passed ?? summary.stepComplete }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                FillingRing(value: share, color: won ? .right : summary.checkpoint != nil ? .note : .accentFill) {
                    VStack(spacing: 0) {
                        Text(share, format: .percent.precision(.fractionLength(0))).font(.word(40)).foregroundStyle(Color.ink)
                        Text(tr("right", "bien")).font(.subheadline).foregroundStyle(Color.inkMuted)
                    }
                }
                .overlay { Burst(trigger: burst) }
                .padding(.top, 48)
                VStack(spacing: 8) {
                    Text(title).font(.word(36)).foregroundStyle(Color.ink).multilineTextAlignment(.center)
                    Text(detail).multilineTextAlignment(.center).foregroundStyle(Color.inkSoft)
                }
                if !summary.skills.isEmpty { SkillList(skills: summary.skills).arrives(1, after: 0.6) }
                VStack(spacing: 10) {
                    if let next = summary.upNext {
                        Button { app.openStep(next.id) } label: { Text(next.kind == .checkpoint ? tr("Take the checkpoint", "Hacer la prueba") : tr("Up next: \(next.title)", "Sigue: \(next.title)")) }
                            .buttonStyle(.press(.primary, wide: true))
                    }
                    Button(summary.checkpoint?.passed == false ? tr("Try again", "Intentar de nuevo") : tr("Practice again", "Practicar otra vez")) { Task { await again() } }
                        .buttonStyle(.press(summary.upNext == nil ? .primary : .quiet, wide: true))
                    if summary.answered > 0, let id = model.session?.sessionId {
                        Button(tr("Review answers", "Revisar respuestas")) {
                            app.cover = nil
                            app.tab = .journey
                            app.journeyPath = NavigationPath([Route.session(id)])
                        }
                        .buttonStyle(.press(.quiet, wide: true))
                    }
                    Button(tr("Done", "Listo")) { app.cover = nil }.buttonStyle(.press(.quiet, wide: true))
                }
            }
            .padding(20)
        }
        .task {
            guard won else { return }
            try? await Task.sleep(for: .seconds(1.35))
            guard !Task.isCancelled else { return }
            burst += 1
            Haptics.shared.play(HapticScore.celebrate)
        }
    }

    private func again() async {
        app.practiced()
        await model.start()
    }

    private var share: Double { summary.checkpoint?.score ?? Double(summary.correct) / Double(max(1, summary.answered)) }

    private var title: String {
        if let checkpoint = summary.checkpoint { return checkpoint.passed ? tr("Checkpoint passed", "Prueba aprobada") : tr("Not yet", "Todavía no") }
        return summary.stepComplete ? tr("Step complete", "Paso completo") : tr("Session done", "Sesión terminada")
    }

    private var detail: String {
        let right = tr("\(summary.correct) of \(summary.answered) right.", "\(summary.correct) de \(summary.answered) bien.")
        let pass = Int(((app.course?.rules.checkpointPass ?? 0.85) * 100).rounded())
        let level = model.session?.levelId ?? 0
        if let checkpoint = summary.checkpoint {
            if checkpoint.passed { return checkpoint.nextLevelUnlocked ? tr("You needed \(pass)%. Level \(level + 1) is unlocked.", "Necesitabas \(pass)%. Ya desbloqueaste el nivel \(level + 1).") : right }
            return tr("You need \(pass)% to pass. Your misses are now in your reviews: practice them and try again.", "Necesitas \(pass)% para aprobar. Tus errores ya están en tus repasos: practícalos y vuelve a intentarlo.")
        }
        if summary.answered == 0 { return tr("No answers this time.", "Esta vez no hubo respuestas.") }
        if summary.stepComplete { return tr("Every skill in this step is solid.", "Todas las habilidades de este paso están firmes.") + " " + right }
        let toGo = summary.skills.reduce(0) { $0 + $1.needed }
        if toGo > 0 { return right + " " + tr("Your progress is saved. Correct answers left to finish the step: \(toGo).", "Tu avance quedó guardado. Respuestas correctas que faltan para terminar el paso: \(toGo).") }
        return right + " " + tr("Everything you missed will come back in reviews.", "Todo lo que fallaste volverá en tus repasos.")
    }
}

// Drops flying out from the middle, in time with the celebration in your hand.
struct Burst: View {
    let trigger: Int
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        if !still {
            ZStack {
                ForEach(0..<18) { i in
                    let angle = Double(i) / 18 * 2 * .pi + (i.isMultiple(of: 2) ? 0.1 : 0)
                    let far = i.isMultiple(of: 3) ? 190.0 : 145.0
                    MarkDrop()
                        .fill([Color.tangerine, .accentFill, .right][i % 3])
                        .frame(width: 110, height: 110)
                        .offset(x: -24, y: -22) // the drop sits low and right in the mark's box
                        .keyframeAnimator(initialValue: Fly(), trigger: trigger) { view, fly in
                            view.rotationEffect(.radians(angle - .pi / 2)).scaleEffect(fly.size).opacity(fly.seen)
                                .offset(x: cos(angle) * far * fly.out, y: sin(angle) * far * fly.out + 60 * fly.out * fly.out)
                        } keyframes: { _ in
                            KeyframeTrack(\.out) { LinearKeyframe(0.15, duration: 0.38); CubicKeyframe(1, duration: 0.75) }
                            KeyframeTrack(\.size) { LinearKeyframe(0, duration: 0.36); SpringKeyframe(1, duration: 0.3); LinearKeyframe(0.3, duration: 0.6) }
                            KeyframeTrack(\.seen) { LinearKeyframe(0, duration: 0.36); LinearKeyframe(1, duration: 0.04); LinearKeyframe(1, duration: 0.45); LinearKeyframe(0, duration: 0.35) }
                        }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }

    private struct Fly { var out = 0.0; var size = 0.0; var seen = 0.0 }
}
