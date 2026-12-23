import Foundation

// The course's text: *asterisks* mark words in the language being learned, **double
// asterisks** mark bold, and explanations have paragraphs, bullets and small tables.
enum RichText {
    enum Style { case plain, target, bold }
    struct Run: Equatable { let text: String; let style: Style }

    enum Block: Equatable {
        case paragraph(String)
        case bullets([String])
        case table(header: [String], rows: [[String]])
    }

    static func parse(_ text: String) -> [Run] {
        var runs: [Run] = []
        var plain = ""
        var rest = Substring(text)
        func flush() {
            if !plain.isEmpty { runs.append(Run(text: plain, style: .plain)); plain = "" }
        }
        while let star = rest.firstIndex(of: "*") {
            plain += rest[..<star]
            rest = rest[star...]
            let mark = rest.hasPrefix("**") ? "**" : "*"
            let body = rest.dropFirst(mark.count)
            guard let end = body.range(of: mark), end.lowerBound > body.startIndex, !body[..<end.lowerBound].contains("\n") else {
                plain += mark
                rest = body
                continue
            }
            flush()
            runs.append(Run(text: String(body[..<end.lowerBound]), style: mark == "**" ? .bold : .target))
            rest = body[end.upperBound...]
        }
        plain += rest
        flush()
        return runs
    }

    static func blocks(_ markdown: String) -> [Block] {
        var blocks: [Block] = []
        var paragraph: [String] = [], bullets: [String] = [], table: [[String]] = []
        func flush() {
            if !paragraph.isEmpty { blocks.append(.paragraph(paragraph.joined(separator: "\n"))); paragraph = [] }
            if !bullets.isEmpty { blocks.append(.bullets(bullets)); bullets = [] }
            if let header = table.first { blocks.append(.table(header: header, rows: Array(table.dropFirst()))); table = [] }
        }
        for raw in markdown.components(separatedBy: "\n") {
            let line = raw.trimmingCharacters(in: .whitespaces)
            if line.isEmpty {
                flush()
            } else if line.hasPrefix("- ") {
                if bullets.isEmpty { flush() }
                bullets.append(String(line.dropFirst(2)))
            } else if line.hasPrefix("|") {
                if table.isEmpty { flush() }
                var cells = line.components(separatedBy: "|").dropFirst().map { $0.trimmingCharacters(in: .whitespaces) }
                if line.hasSuffix("|") { cells.removeLast() }
                let isRule = cells.allSatisfy { !$0.isEmpty && $0.allSatisfy { "-: ".contains($0) } }
                if !isRule { table.append(cells) }
            } else {
                if paragraph.isEmpty { flush() }
                paragraph.append(line)
            }
        }
        flush()
        return blocks
    }
}

// The cue on a verb card: "Todos los días {p} ___".
enum Frames {
    static func fill(_ frame: String, with person: String) -> String {
        frame
            .replacingOccurrences(of: "{p}", with: person)
            .replacingOccurrences(of: "{P}", with: person.prefix(1).uppercased() + person.dropFirst())
    }

    // The same card always gets the same cue.
    static func pick(_ frames: [String], key: String) -> String? {
        guard !frames.isEmpty else { return nil }
        let hash = key.utf16.reduce(UInt32(7)) { $0 &* 31 &+ UInt32($1) }
        return frames[Int(hash % UInt32(frames.count))]
    }
}
