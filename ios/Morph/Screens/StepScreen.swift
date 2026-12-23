import SwiftUI

struct StepScreen: View {
    let id: String
    @Environment(AppModel.self) private var app
    @State private var page = Loaded<StepPage>()

    var body: some View {
        Loading(page: page, retry: load) { page in
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    header(page.step)
                    if page.step.kind == .checkpoint { checkpoint(page.step) } else { lesson(page) }
                    if !page.sessions.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Heading(tr("Your sessions", "Tus sesiones"))
                            ForEach(page.sessions) { SessionLink(session: $0) }
                        }
                    }
                }
                .padding(20)
            }
            .safeAreaInset(edge: .bottom) {
                Button { app.cover = .practice(stepId: id) } label: { Label(startLabel(page), systemImage: "play.fill") }
                    .buttonStyle(.press(.primary, wide: true))
                    .padding(.horizontal, 20)
                    .padding(.bottom, 8)
            }
        }
        .page()
        .navigationBarTitleDisplayMode(.inline)
        .task(id: app.changes) { await load() }
    }

    private func load() async {
        do { page = Loaded(value: try await API.shared.get("/api/v1/steps/\(id)")) }
        catch where error.isCancellation {}
        catch { app.handle(error); page.error = error.text }
    }

    private func startLabel(_ page: StepPage) -> String {
        if page.step.kind == .checkpoint { return tr("Start checkpoint", "Empezar la prueba") }
        if page.step.state == .done { return tr("Practice again", "Practicar otra vez") }
        return page.sessions.isEmpty ? tr("Start practicing", "Empezar a practicar") : tr("Keep going", "Seguir")
    }

    private func header(_ step: StepPage.Step) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Eyebrow(step.kind == .checkpoint
                ? tr("Level \(step.levelId) · Checkpoint", "Nivel \(step.levelId) · Prueba")
                : tr("Level \(step.levelId) · Step \(step.position) of \(step.learnStepCount)", "Nivel \(step.levelId) · Paso \(step.position) de \(step.learnStepCount)"))
                .foregroundStyle(Color.inkMuted)
            Text(step.title).font(.word(36)).foregroundStyle(Color.ink).accessibilityAddTraits(.isHeader)
            if let summary = step.conceptSummary { Text(summary).font(.title3).foregroundStyle(Color.inkSoft) }
        }
    }

    @ViewBuilder private func lesson(_ page: StepPage) -> some View {
        if let text = page.step.explanation {
            VStack(alignment: .leading, spacing: 12) {
                if let title = page.step.conceptTitle { Heading(title) }
                Markdown(text: text)
            }
            .panel().arrives()
        }
        ForEach(page.step.tables) { table in FormTable(table: table).arrives(1) }
        if !page.step.usageSkills.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                Heading(tr("You'll practice using it", "Vas a practicar cómo usarlo"))
                ForEach(page.step.usageSkills, id: \.self) { Label($0, systemImage: "quote.bubble").foregroundStyle(Color.inkSoft) }
            }
            .panel().arrives(2)
        }
        if !page.skills.isEmpty { SkillList(skills: page.skills).arrives(3) }
    }

    @ViewBuilder private func checkpoint(_ step: StepPage.Step) -> some View {
        if let rules = app.course?.rules {
            let pass = Int((rules.checkpointPass * 100).rounded())
            let reward = step.isFinalLevel ? tr("you've finished the course", "habrás terminado el curso") : tr("Level \(step.levelId + 1) unlocks", "se desbloquea el nivel \(step.levelId + 1)")
            Text(tr(
                "\(rules.checkpointSize) mixed sentences drawn from every step in \(step.levelTitle). Get \(pass)% right and \(reward). Miss, and you'll see exactly which steps to revisit.",
                "\(rules.checkpointSize) oraciones mezcladas de todos los pasos de \(step.levelTitle). Acierta el \(pass)% y \(reward). Si no, verás exactamente qué pasos repasar."
            ))
            .foregroundStyle(Color.inkSoft)
        }
        VStack(alignment: .leading, spacing: 12) {
            Heading(tr("Covers", "Incluye"))
            ForEach(step.levelSteps, id: \.self) { Label($0, systemImage: "checkmark.circle.fill").foregroundStyle(Color.inkSoft) }
        }
        .panel().arrives()
    }
}

private struct FormTable: View {
    let table: StepPage.Table

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 2) {
                Heading(table.title)
                if let example = table.example { Text(example).font(.subheadline).foregroundStyle(Color.inkMuted) }
            }
            ScrollView(.horizontal, showsIndicators: false) {
                Grid(alignment: .leading, horizontalSpacing: 22, verticalSpacing: 11) {
                    if table.columns.count > 1 {
                        GridRow {
                            Text("")
                            ForEach(table.columns, id: \.self) { Text($0).font(.word(.subheadline, .bold)).foregroundStyle(Color.accentText) }
                        }
                    }
                    ForEach(Array(table.rows.enumerated()), id: \.offset) { _, row in
                        GridRow {
                            Text(row.label).font(.subheadline).foregroundStyle(Color.inkMuted)
                            ForEach(Array(row.cells.enumerated()), id: \.offset) { _, cell in
                                if let cell { SpokenForm(form: cell.form, irregular: cell.irregular, alternates: cell.alternates) } else { Text("–").foregroundStyle(Color.inkMuted) }
                            }
                        }
                    }
                }
            }
            if table.hasIrregular {
                HStack(spacing: 6) { Circle().fill(Color.tangerine).frame(width: 7, height: 7); Text(tr("Irregular", "Irregular")).font(.caption).foregroundStyle(Color.inkMuted) }
            }
        }
        .panel()
    }
}

// Tap a form to hear it.
private struct SpokenForm: View {
    let form: String
    let irregular: Bool
    let alternates: [String]
    @Environment(AppModel.self) private var app
    @State private var said = 0

    var body: some View {
        Button {
            said += 1
            Haptics.shared.play(HapticScore.tick)
            Voice.shared.say(form, in: app.course?.voice.speech ?? "es-MX")
        } label: {
            HStack(spacing: 5) {
                Text(([form] + alternates).joined(separator: " / ")).font(.word(.title3, .bold)).foregroundStyle(Color.ink)
                if irregular { Circle().fill(Color.tangerine).frame(width: 7, height: 7).offset(y: -5) }
            }
            .keyframeAnimator(initialValue: 1.0, trigger: said) { $0.scaleEffect($1) } keyframes: { _ in
                KeyframeTrack { SpringKeyframe(1.12, duration: 0.12); SpringKeyframe(1, duration: 0.3, spring: .bouncy); CubicKeyframe(1, duration: 0.1) }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(irregular ? tr("\(form), irregular", "\(form), irregular") : form)
        .accessibilityHint(tr("Says it out loud", "Lo dice en voz alta"))
    }
}

struct SkillList: View {
    @Environment(AppModel.self) private var app
    let skills: [SkillState]
    @State private var all = false

    var body: some View {
        let solid = skills.filter(\.solid).count
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Heading(tr("Progress in this step", "Avance en este paso"))
                Spacer()
                Text("\(solid)/\(skills.count)").font(.count).foregroundStyle(Color.inkMuted)
            }
            Bar(value: Double(solid) / Double(max(1, skills.count)), color: .right)
            ForEach(all ? skills : Array(skills.sorted { !$0.solid && $1.solid }.prefix(6))) { skill in
                HStack {
                    Text(skill.title).font(.system(.subheadline, design: .rounded, weight: .medium)).foregroundStyle(Color.ink)
                    Spacer()
                    if skill.solid { Image(systemName: "checkmark.seal.fill").foregroundStyle(Color.right).accessibilityLabel(tr("Solid", "Firme")) }
                    else { Text(tr("\(skill.needed) to go", "faltan \(skill.needed)")).font(.count).foregroundStyle(Color.inkMuted) }
                }
            }
            if skills.count > 6 {
                Button(all ? tr("Show less", "Mostrar menos") : tr("\(skills.count - 6) more", "\(skills.count - 6) más")) { withAnimation(.smooth) { all.toggle() } }
                    .font(.subheadline.weight(.semibold)).buttonStyle(.soft).foregroundStyle(Color.accentText)
            }
            if let rules = app.course?.rules {
                Text(tr("A skill is solid after \(rules.solidCorrect) correct answers, the last \(rules.solidStreak) in a row.", "Una habilidad queda firme tras \(rules.solidCorrect) respuestas correctas, las últimas \(rules.solidStreak) seguidas."))
                    .font(.footnote).foregroundStyle(Color.inkMuted)
            }
        }
        .panel()
    }
}

struct SessionLink: View {
    let session: SessionRow

    var body: some View {
        NavigationLink(value: Route.session(session.id)) {
            HStack(spacing: 14) {
                Ring(value: session.answered > 0 ? Double(session.correct) / Double(session.answered) : 0, size: 42, line: 5, color: .right)
                VStack(alignment: .leading, spacing: 2) {
                    Text(title).font(.word(.headline, .bold)).foregroundStyle(Color.ink).lineLimit(1)
                    Text(tr("\(session.correct) of \(session.answered) right · \(session.minutes) min", "\(session.correct) de \(session.answered) bien · \(session.minutes) min")).font(.subheadline).foregroundStyle(Color.inkMuted)
                }
                Spacer()
                Text(session.startedAt, format: .dateTime.month(.abbreviated).day()).font(.footnote).foregroundStyle(Color.inkMuted)
                Image(systemName: "chevron.right").font(.footnote.weight(.bold)).foregroundStyle(Color.inkMuted)
            }
            .panel(20, padding: 14)
        }
        .buttonStyle(.card)
    }

    private var title: String {
        switch session.kind {
        case .checkpoint: tr("Level \(session.levelId ?? 0) checkpoint", "Prueba del nivel \(session.levelId ?? 0)")
        case .review: tr("Review", "Repaso")
        case .learn: session.stepTitle ?? tr("Practice", "Práctica")
        }
    }
}
