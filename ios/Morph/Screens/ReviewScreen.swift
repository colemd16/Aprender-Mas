import SwiftUI

struct ReviewScreen: View {
    @Environment(AppModel.self) private var app
    @State private var path = NavigationPath()

    var body: some View {
        FeltStack(path: $path) {
            Loading(page: app.review, retry: load) { page in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 12) {
                        due(page).padding(.bottom, 14)
                        Heading(tr("Past sessions", "Sesiones anteriores"))
                        if page.sessions.isEmpty {
                            Text(tr("Your sessions will show up here: every answer, its correction and why.", "Aquí aparecerán tus sesiones: cada respuesta, su corrección y por qué.")).foregroundStyle(Color.inkMuted)
                        }
                        ForEach(page.sessions) { SessionLink(session: $0) }
                    }
                    .padding(20)
                }
                .refreshable { await load() }
            }
            .page()
            .navigationTitle(tr("Review", "Repaso"))
        }
        .task(id: app.changes) { await load() }
    }

    private func load() async { await app.load(\.review, "/api/v1/review") }

    private func due(_ page: ReviewPage) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .center, spacing: 18) {
                Text(page.reviewsDue > 0 ? "\(page.reviewsDue)" : "✓").font(.word(64)).foregroundStyle(page.reviewsDue > 0 ? Color.note : .right).contentTransition(.numericText())
                VStack(alignment: .leading, spacing: 4) {
                    Text(page.reviewsDue > 0 ? tr("to refresh", "para refrescar") : tr("All caught up", "Todo al día")).font(.word(.title2)).foregroundStyle(Color.ink)
                    Text(page.reviewsDue > 0
                        ? tr("Skills come back just before you'd forget them, mixed into your next session.", "Las habilidades vuelven justo antes de que las olvides, mezcladas en tu próxima sesión.")
                        : tr("Skills come back on their own just before you'd forget them.", "Las habilidades vuelven solas justo antes de que las olvides."))
                        .font(.subheadline).foregroundStyle(Color.inkMuted).fixedSize(horizontal: false, vertical: true)
                }
            }
            if page.reviewsDue > 0, let step = page.activeStep {
                Button(tr("Practice now", "Practicar ahora")) { app.cover = .practice(stepId: step.id) }.buttonStyle(.press(.primary, wide: true))
            }
        }
        .panel(30, padding: 22)
    }
}

// A past session, answer by answer.
struct SessionScreen: View {
    let id: String
    @Environment(AppModel.self) private var app
    @State private var page = Loaded<SessionPage>()
    @State private var filter = Filter.all

    private enum Filter: CaseIterable {
        case all, missed, right, asked
        var name: String {
            switch self {
            case .all: tr("All", "Todas")
            case .missed: tr("Missed", "Falladas")
            case .right: tr("Right", "Bien")
            case .asked: tr("Questions", "Preguntas")
            }
        }
        func fits(_ a: SessionPage.Attempt) -> Bool {
            switch self {
            case .all: true
            case .missed: a.verdict == .incorrect
            case .right: a.verdict.isRight
            case .asked: !a.followUps.isEmpty
            }
        }
    }

    var body: some View {
        Loading(page: page, retry: load) { page in
            let review = page.review
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 14) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(review.startedAt, format: .dateTime.weekday(.wide).month().day()).font(.eyebrow).foregroundStyle(Color.inkMuted)
                        Text(review.kind == .checkpoint ? tr("Level \(review.levelId ?? 0) checkpoint", "Prueba del nivel \(review.levelId ?? 0)") : review.stepTitle ?? tr("Practice", "Práctica")).font(.word(34)).foregroundStyle(Color.ink)
                        Text(tr("\(review.correct) of \(review.answered) right · \(review.minutes) min", "\(review.correct) de \(review.answered) bien · \(review.minutes) min") + passed(review)).foregroundStyle(Color.inkSoft)
                    }
                    Picker(tr("Show", "Mostrar"), selection: $filter) {
                        ForEach(Filter.allCases, id: \.self) { f in Text("\(f.name) \(review.attempts.filter(f.fits).count)").tag(f) }
                    }
                    .pickerStyle(.segmented)
                    .onChange(of: filter) { Haptics.shared.play(HapticScore.tick) }
                    let shown = review.attempts.filter(filter.fits)
                    if shown.isEmpty { Text(filter == .missed ? tr("Nothing missed in this session.", "No fallaste nada en esta sesión.") : tr("Nothing to show here.", "No hay nada que mostrar aquí.")).foregroundStyle(Color.inkMuted).padding(.top, 8) }
                    ForEach(shown) { AttemptCard(attempt: $0) }
                    if let step = review.stepId {
                        Button(tr("Practice this step again", "Practicar este paso otra vez")) { app.cover = .practice(stepId: step) }.buttonStyle(.press(.primary, wide: true)).padding(.top, 8)
                    }
                }
                .padding(20)
            }
        }
        .page()
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
    }

    private func passed(_ review: SessionPage.Review) -> String {
        guard let checkpoint = review.checkpoint else { return "" }
        return checkpoint.passed ? tr(" · passed", " · aprobada") : tr(" · not passed", " · no aprobada")
    }

    private func load() async {
        do { page = Loaded(value: try await API.shared.get("/api/v1/sessions/\(id)")) }
        catch where error.isCancellation {}
        catch { app.handle(error); page.error = error.text }
    }
}

// Tap the answer to watch (and feel) it change again.
private struct AttemptCard: View {
    let attempt: SessionPage.Attempt
    @State private var replay = 0

    private var changed: Bool { attempt.changes.contains { $0.op != .same } }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(attempt.prompt).font(.subheadline).foregroundStyle(Color.inkMuted)
                Spacer()
                if attempt.inputMode == "spoken" { Image(systemName: "mic.fill").font(.caption).foregroundStyle(Color.inkMuted).accessibilityLabel(tr("Spoken", "Hablada")) }
                Image(systemName: attempt.verdict == .incorrect ? "xmark.circle.fill" : "checkmark.circle.fill").foregroundStyle(attempt.verdict.color)
            }
            if replay > 0 {
                MorphText(stage: .morph(attempt.changes, attempt.verdict), size: 25).id(replay).onTapGesture { replay += 1 }
            } else {
                Button { replay += 1 } label: {
                    HStack(alignment: .firstTextBaseline) {
                        tracked.font(.word(25, .bold)).multilineTextAlignment(.leading)
                        Spacer()
                        if changed { Image(systemName: "play.circle").foregroundStyle(Color.inkMuted) }
                    }
                }
                .buttonStyle(.card)
                .disabled(!changed)
                .accessibilityLabel(tr("\(attempt.answer), corrected to \(attempt.corrected)", "\(attempt.answer), corregido a \(attempt.corrected)"))
            }
            ForEach(Array(attempt.errors.enumerated()), id: \.offset) { _, mistake in
                VStack(alignment: .leading, spacing: 3) {
                    Text(mistake.label).font(.word(.footnote, .bold)).foregroundStyle(mistake.counts ? Color.wrong : .note)
                    Explain(mistake.explanation, font: .subheadline)
                }
            }
            if let tip = attempt.tip { Label { Explain(tip, font: .subheadline) } icon: { Image(systemName: "lightbulb.fill").foregroundStyle(Color.accentText) } }
            ForEach(Array(attempt.followUps.enumerated()), id: \.offset) { _, item in
                VStack(alignment: .leading, spacing: 4) {
                    Label(item.question, systemImage: "questionmark.bubble.fill").font(.subheadline.weight(.semibold)).foregroundStyle(Color.accentText)
                    Explain(item.answer, font: .subheadline)
                }
            }
        }
        .panel()
    }

    // What was written, with its changes marked in place.
    private var tracked: Text {
        attempt.changes.reduce(Text(verbatim: "")) { sum, op in
            switch op.op {
            case .same: sum + Text(verbatim: op.char).foregroundStyle(Color.ink)
            case .delete: sum + Text(verbatim: op.char).foregroundStyle(Color.wrong.opacity(0.7)).strikethrough()
            case .insert: sum + Text(verbatim: op.char).foregroundStyle(Color.right).underline()
            }
        }
    }
}
