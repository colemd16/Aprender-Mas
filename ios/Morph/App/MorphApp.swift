import SwiftUI

@main
struct MorphApp: App {
    @State private var app = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(app)
                .tint(.accentText)
                .task { await app.start() }
        }
    }
}

struct RootView: View {
    @Environment(AppModel.self) private var app

    var body: some View {
        ZStack {
            Backdrop()
            switch app.phase {
            case .loading: Dripping()
            case .offline(let message):
                Trouble(message: message) { await app.retry() }.padding(24)
            case .signedOut: SignInScreen().transition(.opacity)
            case .welcome: WelcomeScreen().transition(.opacity)
            case .ready: MainTabs().transition(.opacity)
            }
        }
        // Everything is worded again when the language changes.
        .id(app.tongue)
        .environment(\.locale, Tongue.locale)
        .animation(.smooth(duration: 0.45), value: app.phase)
        .onChange(of: app.phase) { old, new in
            if new == .ready, old != .loading { Haptics.shared.play(HapticScore.levelUp) }
        }
    }
}

struct MainTabs: View {
    @Environment(AppModel.self) private var app

    var body: some View {
        @Bindable var app = app
        TabView(selection: $app.tab) {
            Tab(tr("Home", "Inicio"), systemImage: "house.fill", value: AppModel.Tab.home) { HomeScreen() }
            Tab(tr("Journey", "Ruta"), systemImage: "point.bottomleft.forward.to.point.topright.scurvepath.fill", value: AppModel.Tab.journey) { JourneyScreen() }
            Tab(tr("Verbs", "Verbos"), systemImage: "bolt.fill", value: AppModel.Tab.verbs) { VerbsScreen() }
            Tab(tr("Review", "Repaso"), systemImage: "arrow.trianglehead.2.clockwise", value: AppModel.Tab.review) { ReviewScreen() }
        }
        .onChange(of: app.tab) { _, tab in Haptics.shared.play(HapticScore.tab(tab.rawValue)) }
        .fullScreenCover(item: $app.cover) { cover in
            ZStack {
                switch cover {
                case .practice(let stepId): PracticeScreen(stepId: stepId).id(cover.page)
                case .setup(let setup, let step): VerbSetupScreen(initial: setup, startAt: step)
                case .challenge(let setup): ChallengeScreen(setup: setup).id(cover.page)
                }
            }
            .animation(.smooth(duration: 0.35), value: cover)
            .tint(.accentText)
            .environment(\.locale, Tongue.locale)
        }
        .onChange(of: app.cover) { old, new in
            guard (old == nil) != (new == nil) else { return }
            Haptics.shared.play(new == nil ? HapticScore.sheetDown : HapticScore.sheetUp)
        }
    }
}

// A navigation stack you can feel: going in rises, coming back falls, however you do it.
struct FeltStack<Root: View>: View {
    @Binding var path: NavigationPath
    @ViewBuilder var root: Root

    var body: some View {
        NavigationStack(path: $path) {
            root.navigationDestination(for: Route.self) { route in
                switch route {
                case .step(let id): StepScreen(id: id)
                case .session(let id): SessionScreen(id: id)
                case .verb(let infinitive): VerbScreen(infinitive: infinitive)
                }
            }
        }
        .onChange(of: path.count) { old, new in Haptics.shared.play(new > old ? HapticScore.push : HapticScore.pop) }
    }
}
