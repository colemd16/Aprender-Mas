import SwiftUI

struct HomeScreen: View {
    @Environment(AppModel.self) private var app
    @State private var path = NavigationPath()
    @State private var settings = false

    var body: some View {
        FeltStack(path: $path) {
            Loading(page: app.home, retry: load) { home in
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        greeting.padding(.top, 4)
                        JourneyCard(journey: home.journey).arrives()
                        VerbsCard(totals: home.verbs).arrives(1)
                        if home.journey.reviewsDue > 0 { reviews(home.journey.reviewsDue).arrives(2) }
                    }
                    .padding(.horizontal, 20)
                    .padding(.bottom, 24)
                }
                .refreshable { await load() }
            }
            .page()
            .toolbar {
                if #available(iOS 26, *) {
                    // The picture is its own round button; glass around it makes an oval.
                    ToolbarItem(placement: .topBarTrailing) { avatar }.sharedBackgroundVisibility(.hidden)
                } else {
                    ToolbarItem(placement: .topBarTrailing) { avatar }
                }
            }
        }
        .task(id: app.changes) { await load() }
        .sheet(isPresented: $settings) { SettingsScreen().environment(\.locale, Tongue.locale) }
        .onChange(of: settings) { _, open in Haptics.shared.play(open ? HapticScore.sheetUp : HapticScore.sheetDown) }
    }

    private var avatar: some View {
        Button { settings = true } label: { Avatar(size: 40) }
            .buttonStyle(.soft)
            .accessibilityLabel(tr("Settings", "Ajustes"))
    }

    private func load() async { await app.load(\.home, "/api/v1/home") }

    @ViewBuilder private var greeting: some View {
        if let voice = app.course?.voice {
            let hour = Calendar.current.component(.hour, from: .now)
            VStack(alignment: .leading, spacing: 4) {
                Text(hour < 5 ? voice.greeting.evening : hour < 12 ? voice.greeting.morning : hour < 19 ? voice.greeting.afternoon : voice.greeting.evening)
                    .font(.word(40)).foregroundStyle(Color.ink)
                Text(voice.whatToday).font(.eyebrow).tracking(0.8).foregroundStyle(Color.inkMuted)
            }
            .accessibilityElement(children: .combine)
        }
    }

    private func reviews(_ due: Int) -> some View {
        Button { app.tab = .review } label: {
            HStack(spacing: 14) {
                Image(systemName: "arrow.trianglehead.2.clockwise").font(.title2.weight(.bold)).foregroundStyle(Color.note)
                VStack(alignment: .leading, spacing: 2) {
                    Text(Words.reviewsDue(due)).font(.word(.headline, .bold)).foregroundStyle(Color.ink)
                    Text(tr("Mixed into your next session", "Mezclados en tu próxima sesión")).font(.subheadline).foregroundStyle(Color.inkMuted)
                }
                Spacer()
                Image(systemName: "chevron.right").foregroundStyle(Color.inkMuted)
            }
            .panel()
        }
        .buttonStyle(.card)
    }
}

private struct JourneyCard: View {
    @Environment(AppModel.self) private var app
    let journey: Journey

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 8) {
                    Eyebrow(journey.currentLevel.map { tr("Journey · Level \($0.id)", "Ruta · Nivel \($0.id)") } ?? tr("Journey", "Ruta")).foregroundStyle(.white.opacity(0.85))
                    Text(title).font(.word(30)).fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 12)
                if let step = journey.activeStep, step.kind == .learn {
                    Ring(value: step.skillCount > 0 ? Double(journey.activeStepSolid) / Double(step.skillCount) : 0, size: 58, line: 7, color: .white, track: .white.opacity(0.22))
                        .overlay { Text("\(journey.activeStepSolid)/\(step.skillCount)").font(.system(.caption, design: .rounded, weight: .bold)).monospacedDigit() }
                }
            }
            if let step = journey.activeStep {
                HStack(spacing: 10) {
                    Button { app.cover = .practice(stepId: step.id) } label: {
                        Label(tr("Continue", "Continuar"), systemImage: "play.fill")
                            .font(.system(.body, design: .rounded, weight: .bold))
                            .foregroundStyle(Color(red: 0.12, green: 0.17, blue: 0.84))
                            .frame(maxWidth: .infinity, minHeight: 52)
                            .background(.white, in: .capsule)
                    }
                    .buttonStyle(.soft)
                    Button { app.openStep(step.id) } label: {
                        Image(systemName: "book.fill").font(.body.weight(.bold)).frame(width: 52, height: 52).background(.white.opacity(0.18), in: .circle)
                    }
                    .buttonStyle(.soft)
                    .accessibilityLabel(tr("Read about this step", "Leer sobre este paso"))
                }
            }
        }
        .foregroundStyle(.white)
        .padding(22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background {
            RoundedRectangle(cornerRadius: 32, style: .continuous)
                .fill(LinearGradient(colors: [Color(red: 0.36, green: 0.42, blue: 1), Color(red: 0.2, green: 0.27, blue: 1), Color(red: 0.13, green: 0.19, blue: 0.83)], startPoint: .topLeading, endPoint: .bottomTrailing))
                .shadow(color: .accentFill.opacity(0.35), radius: 22, y: 14)
        }
    }

    private var title: String {
        guard !journey.levels.isEmpty else { return tr("Coming soon", "Muy pronto") }
        guard let step = journey.activeStep else { return tr("Every step done", "Todos los pasos listos") }
        return step.kind == .checkpoint ? tr("The checkpoint", "La prueba") : step.title
    }
}

private struct VerbsCard: View {
    @Environment(AppModel.self) private var app
    let totals: VerbTotals

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Eyebrow(tr("Verb challenge", "Reto de verbos")).foregroundStyle(Color.onTangerine)
            // The course's own words, morphing. Tap one to feel it.
            WordToy(words: app.course?.voice.ticker.flatMap { [$0.verb, $0.form] } ?? [], size: 46, color: .onTangerine)
                .frame(minHeight: 58)
            Text(totals.started > 0
                ? tr("\(totals.started) started · \(totals.mastered) mastered", "\(totals.started) empezados · \(totals.mastered) dominados")
                : tr("Every verb, every tense", "Cada verbo, cada tiempo"))
                .font(.system(.subheadline, design: .rounded, weight: .semibold))
            HStack(spacing: 10) {
                Button {
                    if let last = app.lastSetup() { app.cover = .challenge(last) } else { app.cover = .setup(nil, startAt: 0) }
                } label: {
                    Label(app.lastSetup() == nil ? tr("Start a challenge", "Empieza un reto") : tr("Keep conjugating", "Sigue conjugando"), systemImage: "bolt.fill")
                        .font(.system(.body, design: .rounded, weight: .bold))
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background(Color.onTangerine, in: .capsule)
                }
                .buttonStyle(.soft)
                if app.lastSetup() != nil {
                    Button { app.cover = .setup(nil, startAt: 0) } label: {
                        Image(systemName: "slider.horizontal.3").font(.body.weight(.bold)).frame(width: 52, height: 52).background(Color.onTangerine.opacity(0.14), in: .circle)
                    }
                    .buttonStyle(.soft)
                    .accessibilityLabel(tr("Set up a practice", "Preparar una práctica"))
                }
            }
        }
        .foregroundStyle(Color.onTangerine)
        .padding(22)
        .background {
            RoundedRectangle(cornerRadius: 32, style: .continuous)
                .fill(Color.tangerine.gradient)
                .shadow(color: .tangerine.opacity(0.3), radius: 20, y: 12)
        }
    }
}

struct Avatar: View {
    @Environment(AppModel.self) private var app
    var size: CGFloat = 44

    var body: some View {
        Group {
            if let url = app.me?.avatarUrl.flatMap(URL.init) {
                AsyncImage(url: url) { $0.resizable().scaledToFill() } placeholder: { Color.accentFill.opacity(0.15) }
            } else if let country = app.me?.country {
                Text(Country.flag(country)).font(.system(size: size * 0.58)).frame(width: size, height: size).background(Color.ink.opacity(0.07))
            } else {
                Image(systemName: "person.fill").font(.system(size: size * 0.45)).foregroundStyle(Color.inkMuted).frame(width: size, height: size).background(Color.ink.opacity(0.07))
            }
        }
        .frame(width: size, height: size)
        .clipShape(.circle)
    }
}
