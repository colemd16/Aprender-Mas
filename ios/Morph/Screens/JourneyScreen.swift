import SwiftUI

struct JourneyScreen: View {
    @Environment(AppModel.self) private var app
    @State private var journey = Loaded<Journey>()
    @State private var level: Int? // the one being looked at; nothing means the current one
    @State private var refused = [String: Int]() // locked steps shake their heads

    var body: some View {
        @Bindable var app = app
        FeltStack(path: $app.journeyPath) {
            Loading(page: journey, retry: load) { journey in
                if journey.levels.isEmpty { empty } else { content(journey) }
            }
            .page()
            .navigationTitle(tr("Journey", "Ruta"))
        }
        .task(id: "\(app.changes)-\(level ?? 0)") { await load() }
    }

    private func load() async {
        do {
            let page: Journey = try await API.shared.get("/api/v1/journey", level.map { ["level": String($0)] } ?? [:])
            withAnimation(.smooth) { journey = Loaded(value: page) }
        } catch where error.isCancellation {
        } catch {
            app.handle(error)
            journey.error = error.text
        }
    }

    private func content(_ journey: Journey) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                LevelTrack(levels: journey.levels, viewed: journey.viewedLevel?.id) { level = $0 }
                if let viewed = journey.viewedLevel {
                    VStack(alignment: .leading, spacing: 6) {
                        Eyebrow(tr("Level \(viewed.id)", "Nivel \(viewed.id)")).foregroundStyle(Color.inkMuted)
                        Text(viewed.title).font(.word(34)).foregroundStyle(Color.ink).accessibilityAddTraits(.isHeader)
                        Text(viewed.summary).foregroundStyle(Color.inkSoft)
                        Text(tr("\(journey.solidSkills) of \(Words.skills(journey.totalSkills)) solid overall", "\(journey.solidSkills) de \(Words.skills(journey.totalSkills)) firmes en total"))
                            .font(.count).foregroundStyle(Color.inkMuted).padding(.top, 2)
                    }
                    .padding(.horizontal, 20)
                    .id(viewed.id)
                    .transition(.blurReplace)
                }
                VStack(spacing: 0) {
                    ForEach(Array(journey.steps.enumerated()), id: \.element.id) { i, step in
                        row(step, journey, first: i == 0, last: i == journey.steps.count - 1).arrives(i)
                    }
                }
                .padding(.horizontal, 20)
                .id(journey.viewedLevel?.id)
            }
            .padding(.vertical, 12)
        }
        .refreshable { await load() }
    }

    private func row(_ step: JourneyStep, _ journey: Journey, first: Bool, last: Bool) -> some View {
        let active = step.id == journey.activeStep?.id
        return HStack(alignment: .top, spacing: 16) {
            // The path runs behind the steps, solid as far as you've come.
            VStack(spacing: 0) {
                Rectangle().fill(first ? .clear : step.state == .upcoming ? Color.ink.opacity(0.1) : Color.accentFill).frame(width: 4, height: 14)
                node(step, journey, active)
                Rectangle().fill(last ? .clear : step.state == .done ? Color.accentFill : Color.ink.opacity(0.1)).frame(width: 4).frame(maxHeight: .infinity)
            }
            .frame(width: 58)

            VStack(alignment: .leading, spacing: 12) {
                Button {
                    if step.state == .upcoming {
                        refused[step.id, default: 0] += 1
                        Haptics.shared.play(HapticScore.denied)
                    } else {
                        app.journeyPath.append(Route.step(step.id))
                    }
                } label: {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(step.kind == .checkpoint ? tr("Checkpoint", "Prueba") : tr("Step \(step.position)", "Paso \(step.position)")).font(.eyebrow).foregroundStyle(active ? Color.accentText : .inkMuted)
                        Text(step.kind == .checkpoint ? tr("Prove the level", "Demuestra el nivel") : step.title)
                            .font(.word(active ? .title2 : .headline, active ? .heavy : .bold))
                            .foregroundStyle(step.state == .upcoming ? Color.inkMuted : .ink)
                            .multilineTextAlignment(.leading)
                        Text(detail(step, journey)).font(.subheadline).foregroundStyle(Color.inkMuted)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .buttonStyle(.card)
                if active {
                    Button {
                        app.cover = .practice(stepId: step.id)
                    } label: {
                        Label(startLabel(step, journey), systemImage: "play.fill")
                    }
                    .buttonStyle(.press(.primary, wide: true))
                }
            }
            .padding(active ? 18 : 0)
            .background {
                if active {
                    RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Color.panel.opacity(0.85))
                        .overlay { RoundedRectangle(cornerRadius: 26, style: .continuous).strokeBorder(Color.accentFill.opacity(0.35), lineWidth: 1.5) }
                }
            }
            .padding(.top, active ? 0 : 16)
            .padding(.bottom, 20)
        }
        .shake(refused[step.id] ?? 0)
        .accessibilityElement(children: .contain)
    }

    private func node(_ step: JourneyStep, _ journey: Journey, _ active: Bool) -> some View {
        ZStack {
            Circle().fill(step.state == .done ? AnyShapeStyle(Color.accentFill.gradient) : AnyShapeStyle(Color.panel))
            switch step.state {
            case .done: Image(systemName: "checkmark").font(.system(size: 18, weight: .heavy)).foregroundStyle(.white)
            case .active where step.kind == .learn:
                Ring(value: step.skillCount > 0 ? Double(journey.activeStepSolid) / Double(step.skillCount) : 0, size: 46, line: 5)
                Text("\(step.position)").font(.word(17)).foregroundStyle(Color.accentText)
            default:
                Image(systemName: step.kind == .checkpoint ? "flag.checkered" : "lock.fill").font(.system(size: 15, weight: .bold)).foregroundStyle(active ? Color.accentText : Color.ink.opacity(0.3))
            }
        }
        .frame(width: active ? 58 : 44, height: active ? 58 : 44)
        .shadow(color: active ? .accentFill.opacity(0.3) : .clear, radius: 12, y: 5)
        .accessibilityHidden(true)
    }

    private func startLabel(_ step: JourneyStep, _ journey: Journey) -> String {
        if step.kind == .checkpoint { return tr("Take the checkpoint", "Hacer la prueba") }
        return journey.sessionsByStep[step.id] != nil ? tr("Keep going", "Seguir") : tr("Start this step", "Empezar este paso")
    }

    private func detail(_ step: JourneyStep, _ journey: Journey) -> String {
        if step.kind == .checkpoint, let rules = app.course?.rules {
            let pass = Int((rules.checkpointPass * 100).rounded())
            return tr("\(rules.checkpointSize) mixed sentences · \(pass)% to pass", "\(rules.checkpointSize) oraciones mezcladas · \(pass)% para aprobar")
        }
        if step.state == .done { return tr("Solid", "Firme") }
        if step.state == .active { return tr("\(journey.activeStepSolid) of \(Words.skills(step.skillCount)) solid", "\(journey.activeStepSolid) de \(Words.skills(step.skillCount)) firmes") }
        return Words.skills(step.skillCount)
    }

    private var empty: some View {
        VStack(alignment: .leading, spacing: 16) {
            BigQuestion(title: tr("The journey is on its way", "La ruta está en camino"), hint: tr("This course's levels are still being written. Verbs are ready now.", "Todavía estamos escribiendo los niveles de este curso. Los verbos ya están listos."))
            Button(tr("Practice verbs", "Practicar verbos")) { app.tab = .verbs }.buttonStyle(.press(.primary))
        }
        .padding(24)
    }
}

// The levels on a dial you spin past: each one ticks by.
private struct LevelTrack: View {
    let levels: [Level]
    let viewed: Int?
    let pick: (Int) -> Void
    @State private var refused = [Int: Int]()
    @State private var passing: Int?
    @State private var spinning = false // by hand, not by us

    var body: some View {
        ScrollViewReader { reader in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 10) {
                    ForEach(levels) { level in
                        Button {
                            if level.state == .locked {
                                refused[level.id, default: 0] += 1
                                Haptics.shared.play(HapticScore.denied)
                            } else {
                                Haptics.shared.play(HapticScore.tap)
                                pick(level.id)
                            }
                        } label: { chip(level) }
                        .buttonStyle(.card)
                        .shake(refused[level.id] ?? 0)
                        .id(level.id)
                        .accessibilityLabel(tr("Level \(level.id), \(level.title)", "Nivel \(level.id), \(level.title)"))
                        .accessibilityValue(level.state == .locked ? tr("Locked", "Bloqueado") : level.state == .done ? tr("Complete", "Completo") : tr("In progress", "En curso"))
                    }
                }
                .scrollTargetLayout()
                .padding(.horizontal, 20)
            }
            .scrollPosition(id: $passing, anchor: .leading)
            .onScrollPhaseChange { _, phase in spinning = phase == .interacting || phase == .decelerating }
            .onChange(of: passing) { _, _ in if spinning { Haptics.shared.play(HapticScore.tick) } }
            .onChange(of: viewed, initial: true) { _, id in withAnimation(.smooth) { reader.scrollTo(id, anchor: .center) } }
        }
    }

    private func chip(_ level: Level) -> some View {
        let on = level.id == viewed
        return HStack(spacing: 7) {
            Text("\(level.id)").font(.word(20))
            if level.state == .done { Image(systemName: "checkmark").font(.caption.weight(.heavy)) }
            if level.state == .locked { Image(systemName: "lock.fill").font(.caption2) }
        }
        .foregroundStyle(on ? .white : level.state == .locked ? Color.ink.opacity(0.35) : Color.ink)
        .frame(minWidth: 58, minHeight: 50)
        .padding(.horizontal, 4)
        .background(on ? AnyShapeStyle(Color.accentFill.gradient) : AnyShapeStyle(Color.panel.opacity(0.75)), in: .rect(cornerRadius: 18, style: .continuous))
    }
}
