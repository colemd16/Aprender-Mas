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

    // Every page asked for gets a number, so an answer that comes late can't replace a newer
    // one, or bring back a page from before everything was cleared.
    @ObservationIgnored private var asked = 0
    @ObservationIgnored private var clearedAt = 0
    @ObservationIgnored private var shown: [PartialKeyPath<AppModel>: Int] = [:]

    func start() async {
        guard API.shared.hasSession else { phase = .signedOut; return }
        await refresh()
    }

    // For opening the app and trying again: a failure shows as the page itself.
    func refresh() async {
        do { try await reload() } catch { if phase == .loading { phase = .offline(error.text) } }
    }

    // For after something changed: whoever asked says what went wrong.
    func reload() async throws {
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
            throw error
        }
    }

    // Catches up with something that's already saved: if that fails, the saving didn't.
    func reloadSaved() async throws {
        do { try await reload() } catch {
            if APIError(error) == .signedOut { throw error }
            throw APIError.message(tr("That's saved, but Morph couldn't reload. Close the app and open it again to see it.", "Eso quedó guardado, pero Morph no pudo recargar. Cierra la app y ábrela otra vez para verlo."))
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
        clearedAt = asked
        changes += 1
    }

    // Fetches a page into its slot.
    func load<T: Decodable>(_ slot: ReferenceWritableKeyPath<AppModel, Loaded<T>>, _ path: String) async {
        await load(slot) { try await API.shared.get(path) }
    }

    func load<T>(_ slot: ReferenceWritableKeyPath<AppModel, Loaded<T>>, from fetch: () async throws -> T) async {
        asked += 1
        let mine = asked
        func late() -> Bool { mine <= clearedAt || mine < shown[slot] ?? 0 }
        do {
            let value = try await fetch()
            guard !late() else { return }
            shown[slot] = mine
            withAnimation(.smooth) { self[keyPath: slot] = Loaded(value: value) }
        } catch where error.isCancellation {
        } catch {
            guard !late() else { return }
            handle(error)
            self[keyPath: slot].error = error.text
        }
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
        } catch {
            handle(error)
            throw error
        }
        try await reloadSaved()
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
