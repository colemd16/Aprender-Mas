import Foundation

// The last requests that failed, kept on the phone so an error someone saw can be traced:
// when, which address and what went wrong. Never what was sent or what came back.
// With the phone connected, a development build's copy can be read on the Mac:
//   xcrun devicectl device copy from --device <id> --domain-type appDataContainer \
//     --domain-identifier com.softwarebydan.morph \
//     --source "Library/Application Support/failed-requests.log" --destination .
final class FailureLog: @unchecked Sendable {
    static let shared = FailureLog(file: URL.applicationSupportDirectory.appending(path: "failed-requests.log"))

    private let file: URL
    private let keeping: Int
    private let lock = NSLock()

    init(file: URL, keeping: Int = 200) {
        self.file = file
        self.keeping = keeping
    }

    func note(_ request: URLRequest, _ error: Error) {
        if error.isCancellation { return }
        switch error {
        case let error as URLError: write(request, "connection \(error.code.rawValue)")
        case let error as DecodingError: write(request, "unreadable at \(Self.place(error))")
        default: write(request, "\(type(of: error))")
        }
    }

    func note(_ request: URLRequest, _ response: URLResponse) {
        write(request, "status \((response as? HTTPURLResponse)?.statusCode ?? 0)")
    }

    // Which field couldn't be read, not what was in it.
    private static func place(_ error: DecodingError) -> String {
        let path: [CodingKey] = switch error {
        case .keyNotFound(let key, let context): context.codingPath + [key]
        case .typeMismatch(_, let context), .valueNotFound(_, let context), .dataCorrupted(let context): context.codingPath
        @unknown default: []
        }
        return path.isEmpty ? "the top" : path.map { $0.intValue.map(String.init) ?? $0.stringValue }.joined(separator: ".")
    }

    private func write(_ request: URLRequest, _ what: String) {
        let line = "\(Date.now.ISO8601Format()) \(request.httpMethod ?? "GET") \(request.url?.path() ?? "") \(what)"
        lock.lock()
        defer { lock.unlock() }
        let before = (try? String(contentsOf: file, encoding: .utf8))?.split(separator: "\n").map(String.init) ?? []
        try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? ((before + [line]).suffix(keeping).joined(separator: "\n") + "\n").write(to: file, atomically: true, encoding: .utf8)
    }
}
