import Foundation

enum APIError: Error, Equatable {
    case signedOut
    case needsSetup // signed in, but no language picked yet
    case offline
    case message(String) // something the server said, ready to show

    var text: String {
        switch self {
        case .signedOut: tr("You've been signed out.", "Se cerró tu sesión.")
        case .needsSetup: tr("Pick your languages first.", "Primero elige tus idiomas.")
        case .offline: tr("Can't reach Morph. Check your connection and try again.", "No se puede conectar con Morph. Revisa tu conexión e inténtalo de nuevo.")
        case .message(let text): text
        }
    }

    init(_ error: Error) {
        if let error = error as? APIError { self = error }
        else if error is URLError { self = .offline }
        else { self = .message(tr("Something went wrong. Try again.", "Algo salió mal. Inténtalo de nuevo.")) }
    }
}

extension Error {
    var text: String { APIError(self).text }
    // A screen went away mid-request: nothing to tell anyone.
    var isCancellation: Bool { self is CancellationError || (self as? URLError)?.code == .cancelled }
}

// Talks to the same server the web app runs on, with the same sign-in cookies. They're
// kept in the Keychain, since the server swaps them for fresh ones as it goes.
final class API: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    static let shared = API()

    // Another server can be used while developing: launch with `-server http://localhost:3000`.
    let base = URL(string: UserDefaults.standard.string(forKey: "server") ?? "") ?? URL(string: "https://morph.softwarebydan.com")!

    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 60 // grading a sentence can take a while
        config.waitsForConnectivity = false
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        for cookie in CookieVault.load() { config.httpCookieStorage?.setCookie(cookie) }
        return URLSession(configuration: config, delegate: self, delegateQueue: nil)
    }()

    // MARK: Requests

    func get<T: Decodable>(_ path: String, _ query: [String: String] = [:]) async throws -> T {
        try await fetch(request("GET", path, query))
    }

    func post<T: Decodable>(_ path: String, _ body: some Encodable) async throws -> T {
        try await fetch(request("POST", path, body: JSONEncoder().encode(body)))
    }

    func post<T: Decodable>(_ path: String) async throws -> T {
        try await fetch(request("POST", path))
    }

    func call(_ method: String, _ path: String, _ body: some Encodable) async throws {
        _ = try await send(request(method, path, body: JSONEncoder().encode(body)))
    }

    func delete(_ path: String) async throws { _ = try await send(request("DELETE", path)) }

    func upload(jpeg: Data, to path: String) async throws {
        let boundary = "morph-\(UUID().uuidString)"
        var body = Data("--\(boundary)\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"photo.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n".utf8)
        body.append(jpeg)
        body.append(Data("\r\n--\(boundary)--\r\n".utf8))
        var request = request("POST", path, body: body)
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        _ = try await send(request)
    }

    // The tutor's answer, in pieces as it's written.
    func stream(_ path: String, _ body: some Encodable) async throws -> AsyncThrowingStream<String, Error> {
        let request = try request("POST", path, body: JSONEncoder().encode(body))
        let (bytes, response) = try await noting(request) { try await session.bytes(for: request) }
        saveCookies()
        guard (response as? HTTPURLResponse)?.statusCode == 200 else {
            var data = Data()
            for try await byte in bytes { data.append(byte) }
            FailureLog.shared.note(request, response)
            throw failure(response, data)
        }
        return AsyncThrowingStream { continuation in
            let task = Task {
                do {
                    // Bytes go out as text once they're whole characters.
                    var pending = Data()
                    for try await byte in bytes {
                        pending.append(byte)
                        let boundary = byte == UInt8(ascii: " ") || byte == UInt8(ascii: "\n") || pending.count > 24
                        if boundary, let text = String(data: pending, encoding: .utf8) {
                            continuation.yield(text)
                            pending.removeAll()
                        }
                    }
                    if !pending.isEmpty { continuation.yield(String(decoding: pending, as: UTF8.self)) }
                    continuation.finish()
                } catch {
                    FailureLog.shared.note(request, error)
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }

    // MARK: Signing in and out

    private struct Credentials: Encodable { let email: String; let password: String }

    func signIn(email: String, password: String) async throws {
        try await call("POST", "/api/v1/session", Credentials(email: email, password: password))
    }

    func signOut() async {
        try? await delete("/api/v1/session")
        forget()
    }

    func forget() {
        session.configuration.httpCookieStorage?.cookies?.forEach { session.configuration.httpCookieStorage?.deleteCookie($0) }
        CookieVault.clear()
    }

    var hasSession: Bool { session.configuration.httpCookieStorage?.cookies?.contains { $0.name.hasPrefix("sb-") } == true }

    // MARK: Under the hood

    private func request(_ method: String, _ path: String, _ query: [String: String] = [:], body: Data? = nil) -> URLRequest {
        var parts = URLComponents(url: base, resolvingAgainstBaseURL: false)!
        parts.path = path
        if !query.isEmpty { parts.queryItems = query.map { URLQueryItem(name: $0.key, value: $0.value) } }
        var request = URLRequest(url: parts.url!)
        request.httpMethod = method
        request.httpBody = body
        if body != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        request.setValue(Tongue.current.rawValue, forHTTPHeaderField: "Accept-Language")
        // The server words its messages in the language this cookie names.
        let lang = HTTPCookie(properties: [.name: "lang", .value: Tongue.current.rawValue, .domain: base.host() ?? "", .path: "/"])
        if let lang { session.configuration.httpCookieStorage?.setCookie(lang) }
        return request
    }

    private func send(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await noting(request) { try await session.data(for: request) }
        saveCookies()
        guard let status = (response as? HTTPURLResponse)?.statusCode, (200..<300).contains(status) else {
            FailureLog.shared.note(request, response)
            throw failure(response, data)
        }
        return data
    }

    private func fetch<T: Decodable>(_ request: URLRequest) async throws -> T {
        let data = try await send(request)
        return try await noting(request) { try JSONDecoder.morph.decode(T.self, from: data) }
    }

    // Whatever goes wrong is written down before it's passed on.
    private func noting<T>(_ request: URLRequest, _ work: () async throws -> T) async throws -> T {
        do { return try await work() } catch {
            FailureLog.shared.note(request, error)
            throw error
        }
    }

    private struct ServerError: Decodable { let error: String?; let code: String? }

    private func failure(_ response: URLResponse, _ data: Data) -> APIError {
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        let said = try? JSONDecoder().decode(ServerError.self, from: data)
        // The web's own answer to being signed out is a trip to its sign-in page.
        if status == 401 || (300..<400).contains(status) { return .signedOut }
        if said?.code == "needs_setup" { return .needsSetup }
        if let text = said?.error, status < 500 { return .message(text) }
        return .message(tr("Morph is having trouble right now. Try again in a moment.", "Morph tiene problemas ahora. Inténtalo de nuevo en un momento."))
    }

    private func saveCookies() { CookieVault.save(session.configuration.httpCookieStorage?.cookies ?? []) }

    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest) async -> URLRequest? {
        nil
    }
}

// The sign-in cookies, in the Keychain.
private enum CookieVault {
    struct Saved: Codable, Equatable { let name: String; let value: String; let domain: String; let path: String; let secure: Bool; let expires: Date? }

    private static let lock = NSLock()
    nonisolated(unsafe) private static var last: [Saved] = []
    private static let query: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword, kSecAttrService: "com.softwarebydan.morph", kSecAttrAccount: "session",
    ]

    static func save(_ cookies: [HTTPCookie]) {
        let saved = cookies
            .filter { $0.name.hasPrefix("sb-") }
            .map { Saved(name: $0.name, value: $0.value, domain: $0.domain, path: $0.path, secure: $0.isSecure, expires: $0.expiresDate) }
            .sorted { $0.name < $1.name }
        lock.lock()
        defer { lock.unlock() }
        guard saved != last, let data = try? JSONEncoder().encode(saved) else { return }
        last = saved
        SecItemDelete(query as CFDictionary)
        guard !saved.isEmpty else { return }
        var item = query
        item[kSecValueData] = data
        item[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(item as CFDictionary, nil)
    }

    static func load() -> [HTTPCookie] {
        var search = query
        search[kSecReturnData] = true
        var found: AnyObject?
        guard SecItemCopyMatching(search as CFDictionary, &found) == errSecSuccess, let data = found as? Data,
              let saved = try? JSONDecoder().decode([Saved].self, from: data) else { return [] }
        return saved.compactMap { c in
            var properties: [HTTPCookiePropertyKey: Any] = [.name: c.name, .value: c.value, .domain: c.domain, .path: c.path]
            if c.secure { properties[.secure] = "TRUE" }
            if let expires = c.expires { properties[.expires] = expires }
            return HTTPCookie(properties: properties)
        }
    }

    static func clear() {
        lock.lock()
        defer { lock.unlock() }
        last = []
        SecItemDelete(query as CFDictionary)
    }
}
