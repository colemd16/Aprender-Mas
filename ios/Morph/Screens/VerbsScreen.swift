import SwiftUI

enum VerbSet: String, CaseIterable, Identifiable {
    case common, irregular, reflexive, started, all
    var id: String { rawValue }
    var name: String {
        switch self {
        case .common: tr("Most common", "Más comunes")
        case .irregular: tr("Irregular", "Irregulares")
        case .reflexive: tr("Reflexive", "Reflexivos")
        case .started: tr("In progress", "En progreso")
        case .all: tr("All", "Todos")
        }
    }
    func has(_ verb: VerbItem) -> Bool {
        switch self {
        case .common: verb.common
        case .irregular: verb.irregular
        case .reflexive: verb.reflexive
        case .started: verb.started
        case .all: true
        }
    }
}

extension [VerbItem] {
    // Ignores accents and case: "oir" finds oír.
    func matching(_ search: String) -> [VerbItem] {
        let q = MorphScore.fold(search.trimmingCharacters(in: .whitespaces))
        return q.isEmpty ? self : filter { MorphScore.fold($0.infinitive).contains(q) || MorphScore.fold($0.gloss).contains(q) }
    }
}

struct VerbsScreen: View {
    @Environment(AppModel.self) private var app
    @State private var path = NavigationPath()
    @State private var search = ""
    @State private var set = VerbSet.common

    var body: some View {
        FeltStack(path: $path) {
            Loading(page: app.verbs, retry: load) { list in
                let shown = list.verbs.filter { search.isEmpty ? set.has($0) : true }.matching(search)
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 10) {
                        if search.isEmpty { top(list).padding(.bottom, 12) }
                        SetPicker(set: $set, among: VerbSet.allCases.filter { s in list.verbs.contains(where: s.has) || s == .started })
                            .opacity(search.isEmpty ? 1 : 0.4).padding(.horizontal, -20)
                        ForEach(shown) { VerbRow(verb: $0) }
                        if shown.isEmpty {
                            Text(search.isEmpty
                                ? tr("No verbs in progress yet. Practice a few and they'll show up here.", "Todavía no tienes verbos en progreso. Practica algunos y aparecerán aquí.")
                                : tr("No verb matches “\(search)”.", "Ningún verbo coincide con “\(search)”."))
                                .foregroundStyle(Color.inkMuted).padding(.top, 12)
                        }
                    }
                    .padding(20)
                }
                .searchable(text: $search, prompt: Text(app.course?.searchExample ?? ""))
                .refreshable { await load() }
            }
            .page()
            .navigationTitle(tr("Verbs", "Verbos"))
        }
        .task(id: app.changes) { await load() }
    }

    private func load() async { await app.load(\.verbs, "/api/v1/verbs") }

    private func top(_ list: VerbList) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 0) {
                stat(list.started, tr("started", "empezados"))
                stat(list.mastered, tr("mastered", "dominados"))
                stat(list.correct, tr("right answers", "aciertos"))
            }
            if let last = app.lastSetup() {
                Button { app.cover = .challenge(last) } label: { Label(tr("Practice again", "Practicar de nuevo") + " · " + describe(last), systemImage: "bolt.fill") }
                    .buttonStyle(.press(.tangerine, wide: true))
                Button { app.cover = .setup(nil, startAt: 0) } label: { Label(tr("Set up a practice", "Preparar una práctica"), systemImage: "slider.horizontal.3") }
                    .buttonStyle(.press(.quiet, wide: true))
            } else {
                Button { app.cover = .setup(nil, startAt: 0) } label: { Label(tr("Set up a practice", "Preparar una práctica"), systemImage: "bolt.fill") }
                    .buttonStyle(.press(.tangerine, wide: true))
            }
        }
        .panel(30, padding: 20)
    }

    private func describe(_ setup: ChallengeSetup) -> String {
        if let set = setup.set.flatMap(VerbSet.init) { return set.name }
        let verbs = setup.verbs ?? []
        return verbs.count <= 2 ? verbs.joined(separator: ", ") : Words.verbs(verbs.count)
    }

    private func stat(_ n: Int, _ label: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("\(n)").font(.word(30)).foregroundStyle(Color.ink).contentTransition(.numericText())
            Text(label).font(.footnote).foregroundStyle(Color.inkMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

struct SetPicker: View {
    @Binding var set: VerbSet
    let among: [VerbSet]
    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(among) { s in
                    Button {
                        guard s != set else { return }
                        Haptics.shared.play(HapticScore.tick)
                        withAnimation(.snappy) { set = s }
                    } label: {
                        Text(s.name).font(.system(.subheadline, design: .rounded, weight: .bold))
                            .foregroundStyle(s == set ? Color.ground : .inkSoft)
                            .padding(.horizontal, 15).frame(minHeight: 38)
                            .background(s == set ? Color.ink : Color.ink.opacity(0.07), in: .capsule)
                    }
                    .buttonStyle(.card)
                    .accessibilityAddTraits(s == set ? .isSelected : [])
                }
            }
            .padding(.horizontal, 20)
        }
    }
}

private struct VerbRow: View {
    let verb: VerbItem
    var body: some View {
        NavigationLink(value: Route.verb(verb.infinitive)) {
            HStack(spacing: 14) {
                VStack(alignment: .leading, spacing: 1) {
                    Text(verb.infinitive).font(.word(.title3, .bold)).foregroundStyle(Color.ink)
                    Text(verb.gloss).font(.subheadline).foregroundStyle(Color.inkMuted).lineLimit(1)
                }
                Spacer()
                if verb.started {
                    if let level = verb.level { Text(Words.level(level.name)).font(.count).foregroundStyle(Color.inkMuted) }
                    Ring(value: verb.share, size: 30, line: 4.5, color: .tangerine)
                }
                Image(systemName: "chevron.right").font(.footnote.weight(.bold)).foregroundStyle(Color.inkMuted.opacity(0.6))
            }
            .panel(18, padding: 13)
        }
        .buttonStyle(.card)
    }
}

struct VerbScreen: View {
    let infinitive: String
    @Environment(AppModel.self) private var app
    @State private var page = Loaded<VerbPage>()
    @State private var guide: CourseInfo.Tense?

    var body: some View {
        Loading(page: page, retry: load) { verb in
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    HStack(alignment: .center) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(verb.infinitive).font(.word(48)).foregroundStyle(Color.ink).minimumScaleFactor(0.6).lineLimit(1)
                            Text(verb.gloss + (verb.irregular ? tr(" · irregular", " · irregular") : "")).font(.title3).foregroundStyle(Color.inkMuted)
                        }
                        Spacer()
                        Ring(value: verb.share, size: 62, line: 8, color: .tangerine)
                    }
                    if let weakest = verb.tenses.min(by: { $0.correct < $1.correct }), verb.share > 0, verb.level?.name != "Mastered" {
                        Text(tr("Weakest tense: \(weakest.name). Practicing the whole verb works on the weakest tenses first.", "Tiempo más flojo: \(weakest.name). Practicar el verbo completo trabaja primero los tiempos más flojos."))
                            .foregroundStyle(Color.inkSoft)
                    }
                    ForEach(Array(verb.tenses.enumerated()), id: \.element.id) { i, tense in row(tense).arrives(min(i, 8)) }
                }
                .padding(20)
            }
            .safeAreaInset(edge: .bottom) {
                Button { app.cover = .setup(ChallengeSetup(verbs: [infinitive], set: nil, tenses: [], goal: nil), startAt: 1) } label: {
                    Label(tr("Practice \(infinitive)", "Practicar \(infinitive)"), systemImage: "bolt.fill")
                }
                .buttonStyle(.press(.tangerine, wide: true))
                .padding(.horizontal, 20).padding(.bottom, 8)
            }
        }
        .page()
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item: $guide) { TenseSheet(tense: $0) }
        .task(id: app.changes) { await load() }
    }

    private func row(_ tense: VerbPage.Tense) -> some View {
        let levels = app.course?.rules.verbLevels ?? []
        let next = levels.next(after: tense.correct)
        return HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 6) {
                    Text(tense.name).font(.word(.headline, .bold)).foregroundStyle(Color.ink)
                    if tense.irregular { Circle().fill(Color.tangerine).frame(width: 7, height: 7).accessibilityLabel(tr("Irregular", "Irregular")) }
                    Button { guide = app.course?.tense(tense.tenseId) } label: { Image(systemName: "info.circle").foregroundStyle(Color.inkMuted) }
                        .buttonStyle(.soft)
                        .accessibilityLabel(tr("When \(tense.name) is used", "Cuándo se usa \(tense.name)"))
                }
                if let meaning = tense.meaning { Text(meaning).font(.subheadline).foregroundStyle(Color.inkMuted) }
                HStack(spacing: 10) {
                    Bar(value: Double(tense.correct) / Double(next?.at ?? max(1, tense.correct)), color: .tangerine, height: 6)
                    Text(next.map { "\(tense.correct)/\($0.at)" } ?? "\(tense.correct)").font(.count).foregroundStyle(Color.inkMuted)
                    Text(Words.level(tense.level?.name)).font(.count).foregroundStyle(Color.inkSoft)
                }
            }
            Button { app.cover = .challenge(ChallengeSetup(verbs: [infinitive], set: nil, tenses: [tense.tenseId], goal: nil)) } label: {
                Image(systemName: "play.fill").font(.system(size: 15, weight: .bold)).foregroundStyle(Color.onTangerine).frame(width: 44, height: 44).background(Color.tangerine.gradient, in: .circle)
            }
            .buttonStyle(.soft)
            .accessibilityLabel(tr("Practice \(tense.name)", "Practicar \(tense.name)"))
        }
        .panel(20, padding: 14)
    }

    private func load() async {
        do { page = Loaded(value: try await API.shared.get("/api/v1/verbs/detail", ["verb": infinitive])) }
        catch where error.isCancellation {}
        catch { app.handle(error); page.error = error.text }
    }
}

// When a tense is used and how it's built.
struct TenseSheet: View {
    let tense: CourseInfo.Tense
    var meaning: String?
    @Environment(AppModel.self) private var app

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(tense.name).font(.word(34)).foregroundStyle(Color.ink)
                    Text(tense.targetName).font(.title3).foregroundStyle(Color.inkMuted)
                    if let meaning { Text("“\(meaning)”").foregroundStyle(Color.inkSoft).padding(.top, 4) }
                }
                if let guide = tense.guide {
                    VStack(alignment: .leading, spacing: 10) {
                        Heading(tr("When it's used", "Cuándo se usa"))
                        ForEach(guide.when, id: \.self) { line in
                            HStack(alignment: .firstTextBaseline, spacing: 10) { Text("•").foregroundStyle(Color.tangerine); Explain(line) }
                        }
                        Flow { ForEach(guide.signals, id: \.self) { s in Pill(color: .accentText) { Text(s) } } }
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        Text(guide.example.target).font(.word(.title3, .bold)).foregroundStyle(Color.ink)
                        Text(guide.example.native).foregroundStyle(Color.inkMuted)
                    }
                    .panel()
                    VStack(alignment: .leading, spacing: 8) {
                        Heading(tr("How it's built", "Cómo se forma"))
                        Explain(guide.build)
                    }
                }
                Group {
                    if let at = tense.taughtIn {
                        let known = app.course?.taught.contains(tense.id) == true
                        Text((known ? tr("Covered in the journey: ", "Ya lo viste en la ruta: ") : tr("Not covered in the journey yet. It's taught in ", "Todavía no lo viste en la ruta. Se enseña en ")) + tr("Level \(at.level), \(at.title).", "Nivel \(at.level), \(at.title)."))
                    } else {
                        Text(tr("Not part of the journey's steps. The verb challenge is the place to learn it.", "No está en los pasos de la ruta: el reto de verbos es el lugar para aprenderlo."))
                    }
                }
                .font(.footnote).foregroundStyle(Color.inkMuted)
            }
            .padding(24)
            .padding(.top, 10)
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .presentationBackground(.regularMaterial)
        .onAppear { Haptics.shared.play(HapticScore.sheetUp) }
        .onDisappear { Haptics.shared.play(HapticScore.sheetDown) }
    }
}
