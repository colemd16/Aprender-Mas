import Foundation

// One character of a correction, as it's drawn and felt.
struct DiffOp: Hashable {
    enum Op { case same, delete, insert }
    let op: Op
    let char: String
}

// One character of a correction, as the server sends it (src/domain/grading/diff.ts).
struct ServerOp: Codable, Hashable {
    enum Op: String, Codable { case same, delete, insert, accent }
    let op: Op
    let char: String
}

extension [ServerOp] {
    // The server sends an accent as one step with only the new letter. Here it's the old
    // letter flipping to the new one, so the old one comes from the answer.
    func changes(from answer: String) -> [DiffOp] {
        let written = Array<Character>(answer)
        var at = 0
        return flatMap { step -> [DiffOp] in
            defer { if step.op != .insert { at += 1 } }
            switch step.op {
            case .same: return [DiffOp(op: .same, char: step.char)]
            case .delete: return [DiffOp(op: .delete, char: step.char)]
            case .insert: return [DiffOp(op: .insert, char: step.char)]
            case .accent:
                let plain = MorphScore.fold(step.char)
                let old = written.indices.contains(at) ? String(written[at]) : plain
                return [DiffOp(op: .delete, char: MorphScore.fold(old) == plain ? old : plain), DiffOp(op: .insert, char: step.char)]
            }
        }
    }
}

// The timing of a word changing into the right one. The letters on screen and the
// taps in your hand are both played from this, so every letter that moves is felt
// at the moment it moves.
struct MorphScore: Equatable {
    enum Kind: Equatable {
        case remove // a letter dissolves
        case insert // a letter drops in
        case accent // a letter flips to the same letter with (or without) its accent
    }

    struct Change: Equatable {
        let time: Double
        let kind: Kind
        let ops: [Int] // the diff entries this change plays
        let progress: Double // 0…1 through the correction
    }

    static let leadIn = 0.28
    static let slowestStep = 0.11
    static let longestRun = 2.2

    let changes: [Change]
    let step: Double

    init(_ diff: [DiffOp]) {
        var found: [(Kind, [Int])] = []
        var i = 0
        while i < diff.count {
            let here = diff[i]
            if here.op == .same { i += 1; continue }
            if i + 1 < diff.count, diff[i + 1].op != .same, diff[i + 1].op != here.op, Self.fold(here.char) == Self.fold(diff[i + 1].char) {
                found.append((.accent, [i, i + 1]))
                i += 2
                continue
            }
            found.append((here.op == .delete ? .remove : .insert, [i]))
            i += 1
        }
        let step = found.isEmpty ? 0 : min(Self.slowestStep, Self.longestRun / Double(found.count))
        self.step = step
        changes = found.enumerated().map { n, change in
            Change(
                time: Self.leadIn + Double(n) * step,
                kind: change.0,
                ops: change.1,
                progress: found.count == 1 ? 1 : Double(n) / Double(found.count - 1)
            )
        }
    }

    var isUnchanged: Bool { changes.isEmpty }

    // When the verdict lands: just after the last letter settles.
    var verdictTime: Double { (changes.last?.time ?? 0.04) + 0.24 }

    static func fold(_ s: String) -> String {
        s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX"))
    }
}

// The letter-by-letter difference between two words, for the words that morph on their
// own (Home, Sign in). Answers use the server's.
enum CharDiff {
    static func between(_ from: String, _ to: String) -> [DiffOp] {
        let a = Array(from), b = Array(to)
        var lengths = Array(repeating: Array(repeating: 0, count: b.count + 1), count: a.count + 1)
        for i in stride(from: a.count - 1, through: 0, by: -1) {
            for j in stride(from: b.count - 1, through: 0, by: -1) {
                lengths[i][j] = a[i] == b[j] ? lengths[i + 1][j + 1] + 1 : max(lengths[i + 1][j], lengths[i][j + 1])
            }
        }
        var ops: [DiffOp] = []
        var i = 0, j = 0
        while i < a.count || j < b.count {
            if i < a.count, j < b.count, a[i] == b[j] {
                ops.append(DiffOp(op: .same, char: String(a[i])))
                i += 1; j += 1
            } else if i < a.count, j == b.count || lengths[i + 1][j] >= lengths[i][j + 1] {
                ops.append(DiffOp(op: .delete, char: String(a[i])))
                i += 1
            } else {
                ops.append(DiffOp(op: .insert, char: String(b[j])))
                j += 1
            }
        }
        return ops
    }
}
