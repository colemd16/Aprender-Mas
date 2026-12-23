import SwiftUI

// Who's signed in, what they're learning, and the pages the tabs share.
@MainActor @Observable
final class AppModel {
    enum Phase: Equatable { case loading, offline(String), signedOut, welcome, ready }
    enum Tab: Int, Hashable, CaseIterable { case home, journey, verbs, review }

    // Something that takes over the whole screen.
    enum Cover: Identifiable, Equatable {
        case practice(stepId: String)
        case setup(ChallengeSetup?, startAt: Int)
        case challenge(ChallengeSetup)
        // One id for all of them: going from setup into a challenge swaps the page
        // in place instead of closing one screen and opening another.
        var id: String { "cover" }
        var page: String {
            switch self {
            case .practice(let id): "practice-\(id)"
            case .setup: "setup"
            case .challenge(let setup): "challenge-\(setup.hashValue)"
            }
        }
    }

    private(set) var phase = Phase.loading
    private(set) var me: Me?
    private(set) var course: CourseInfo?
    private(set) var tongue = Tongue.current
    var tab = Tab.home
    var journeyPath = NavigationPath()
    var cover: Cover?
    // Goes up whenever something was practiced or changed, so pages know to refresh.
    private(set) var changes = 0

    var home = Loaded<Home>()
    var review = Loaded<ReviewPage>()
    var verbs = Loaded<VerbList>()

    func start() async {
        guard API.shared.hasSession else { phase = .signedOut; return }
        await refresh()
    }

    func refresh() async {
        do {
            let me: Me = try await API.shared.get("/api/v1/me")
            self.me = me
            if let native = me.nativeLanguage, native != tongue { speak(native) }
            guard me.course != nil else { phase = .welcome; return }
            let info: CourseInfo = try await API.shared.get("/api/v1/course")
            if info.id != course?.id { clearPages() }
            course = info
            phase = .ready
        } catch {
            handle(error)
            if phase == .loading { phase = .offline(error.text) }
        }
    }

    func speak(_ lang: Lang) {
        Tongue.current = lang
        tongue = lang
    }

    func retry() async {
        phase = .loading
        await refresh()
    }

    // Being signed out can turn up in the middle of anything.
    func handle(_ error: Error) {
        switch APIError(error) {
        case .signedOut:
            API.shared.forget()
            reset()
        case .needsSetup: phase = .welcome
        default: break
        }
    }

    func signOut() async {
        await API.shared.signOut()
        reset()
    }

    private func reset() {
        me = nil
        course = nil
        cover = nil
        tab = .home
        journeyPath = NavigationPath()
        clearPages()
        phase = .signedOut
    }

    private func clearPages() {
        home = Loaded()
        review = Loaded()
        verbs = Loaded()
        changes += 1
    }

    func practiced() { changes += 1 }

    // Change something about the profile, then catch up with what it changed.
    struct Change: Encodable {
        var change: String
        var native: String?
        var country: String?
        var learn: String?
        var code: String?
    }

    func change(_ change: Change) async throws {
        do {
            try await API.shared.call("PATCH", "/api/v1/me", change)
            await refresh()
        } catch {
            handle(error)
            throw error
        }
    }

    func openStep(_ id: String) {
        cover = nil
        tab = .journey
        journeyPath = NavigationPath([Route.step(id)])
    }

    // MARK: The last challenge set up, per course

    func lastSetup() -> ChallengeSetup? {
        guard let course, let data = UserDefaults.standard.data(forKey: "setup-\(course.id)") else { return nil }
        return try? JSONDecoder().decode(ChallengeSetup.self, from: data)
    }

    func remember(_ setup: ChallengeSetup) {
        guard let course else { return }
        UserDefaults.standard.set(try? JSONEncoder().encode(setup), forKey: "setup-\(course.id)")
    }
}

// A page's data: what's here, and what went wrong if it isn't.
struct Loaded<T> {
    var value: T?
    var error: String?
}

enum Route: Hashable {
    case step(String)
    case session(String)
    case verb(String)
}
