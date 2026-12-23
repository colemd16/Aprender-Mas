import Foundation

// Every feeling in the app, written down as beats: when, how hard, how sharp, and for
// how long (nothing for a tap, a duration for a hum). `Haptics` plays them.
struct Beat: Equatable {
    var time: Double
    var intensity: Double
    var sharpness: Double
    var duration: Double = 0
    var fades = false // a hum that dies away
}

enum Verdict: String, Codable {
    case correct, acceptable, incorrect
    var isRight: Bool { self != .incorrect }
}

enum HapticScore {
    // MARK: The word changing

    // Letters leaving are dull and heavy, letters arriving are crisp and get crisper as the
    // word comes together, an accent landing is a quick double tick. The verdict follows
    // once the last letter has settled.
    static func morph(_ score: MorphScore, verdict: Verdict?) -> [Beat] {
        var beats: [Beat] = []
        // Long corrections move fast: ease off so they purr rather than rattle.
        let crowd = score.step >= 0.08 ? 1.0 : max(0.55, score.step / 0.08)
        for change in score.changes {
            let t = change.time, p = change.progress
            switch change.kind {
            case .remove:
                beats.append(Beat(time: t, intensity: 0.62 * crowd, sharpness: 0.12))
                beats.append(Beat(time: t + 0.01, intensity: 0.34 * crowd, sharpness: 0.05, duration: 0.07, fades: true))
            case .insert:
                beats.append(Beat(time: t, intensity: (0.55 + 0.3 * p) * crowd, sharpness: 0.5 + 0.45 * p))
            case .accent:
                beats.append(Beat(time: t, intensity: 0.4 * crowd, sharpness: 0.85))
                beats.append(Beat(time: t + 0.045, intensity: 0.75 * crowd, sharpness: 1))
            }
        }
        if let verdict { beats += Self.verdict(verdict).shifted(by: score.verdictTime) }
        return beats
    }

    static func verdict(_ verdict: Verdict) -> [Beat] {
        switch verdict {
        case .correct:
            return [
                Beat(time: 0, intensity: 0.55, sharpness: 0.45),
                Beat(time: 0.09, intensity: 0.95, sharpness: 0.75),
                Beat(time: 0.1, intensity: 0.4, sharpness: 0.35, duration: 0.22, fades: true),
            ]
        case .acceptable:
            return [Beat(time: 0, intensity: 0.5, sharpness: 0.5), Beat(time: 0.1, intensity: 0.7, sharpness: 0.6)]
        case .incorrect:
            // Settled, not scolding: the word is right now, even if the answer wasn't.
            return [Beat(time: 0, intensity: 0.7, sharpness: 0.2), Beat(time: 0.02, intensity: 0.35, sharpness: 0.08, duration: 0.18, fades: true)]
        }
    }

    // One loop of the heartbeat felt while an answer is being checked.
    static let heartbeatLength = 1.15
    static let heartbeat: [Beat] = [
        Beat(time: 0, intensity: 0.42, sharpness: 0.1),
        Beat(time: 0.17, intensity: 0.26, sharpness: 0.06),
        Beat(time: 0.18, intensity: 0.14, sharpness: 0.02, duration: 0.3, fades: true),
    ]

    // A right answer in a run: each one lands a little harder, and past five it picks up grace notes.
    static func run(_ n: Int) -> [Beat] {
        let level = min(Double(n), 10) / 10
        var beats = [Beat(time: 0, intensity: 0.5 + 0.45 * level, sharpness: 0.45 + 0.4 * level)]
        if n >= 3 { beats.append(Beat(time: 0.07, intensity: 0.45 + 0.4 * level, sharpness: 0.8)) }
        if n >= 5 { beats.append(Beat(time: 0.13, intensity: 0.55 + 0.4 * level, sharpness: 0.95)) }
        return beats
    }

    // MARK: Getting around

    static let press = [Beat(time: 0, intensity: 0.5, sharpness: 0.55)]
    static let release = [Beat(time: 0, intensity: 0.3, sharpness: 0.8)]
    static let tap = [Beat(time: 0, intensity: 0.55, sharpness: 0.6)]
    static let tick = [Beat(time: 0, intensity: 0.38, sharpness: 0.75)]
    static let key = [Beat(time: 0, intensity: 0.32, sharpness: 0.6)]
    // Going in rises, coming back falls.
    static let push = [Beat(time: 0, intensity: 0.3, sharpness: 0.3), Beat(time: 0.07, intensity: 0.6, sharpness: 0.65)]
    static let pop = [Beat(time: 0, intensity: 0.5, sharpness: 0.5), Beat(time: 0.07, intensity: 0.25, sharpness: 0.2)]
    static let sheetUp = [Beat(time: 0, intensity: 0.2, sharpness: 0.1, duration: 0.16), Beat(time: 0.17, intensity: 0.5, sharpness: 0.45)]
    static let sheetDown = [Beat(time: 0, intensity: 0.35, sharpness: 0.15), Beat(time: 0.02, intensity: 0.2, sharpness: 0.05, duration: 0.12, fades: true)]
    static let on = [Beat(time: 0, intensity: 0.35, sharpness: 0.4), Beat(time: 0.06, intensity: 0.65, sharpness: 0.85)]
    static let off = [Beat(time: 0, intensity: 0.45, sharpness: 0.35), Beat(time: 0.06, intensity: 0.25, sharpness: 0.15)]
    // Four tabs, four pitches, left to right.
    static func tab(_ index: Int) -> [Beat] { [Beat(time: 0, intensity: 0.5, sharpness: min(1, 0.3 + 0.2 * Double(index)))] }
    static let send = [Beat(time: 0, intensity: 0.7, sharpness: 0.5), Beat(time: 0.015, intensity: 0.4, sharpness: 0.3, duration: 0.14, fades: true)]
    static let denied = (0..<3).map { Beat(time: Double($0) * 0.07, intensity: 0.6 - 0.12 * Double($0), sharpness: 0.25) }
    static let failed = [
        Beat(time: 0, intensity: 0.8, sharpness: 0.3), Beat(time: 0.11, intensity: 0.8, sharpness: 0.3), Beat(time: 0.24, intensity: 0.55, sharpness: 0.1),
    ]
    static let word = [Beat(time: 0, intensity: 0.2, sharpness: 0.45)] // the tutor's answer arriving, word by word

    // A ring or bar filling: ticks that climb and close with a click.
    static func fill(to share: Double, over duration: Double) -> [Beat] {
        guard share > 0.01 else { return [] }
        let n = max(2, Int((14 * share).rounded()))
        var beats = (0..<n).map { i -> Beat in
            let p = Double(i) / Double(n)
            // Matches an ease-out: quick at first, slowing as it arrives.
            return Beat(time: duration * (1 - pow(1 - p, 0.55)), intensity: 0.18 + 0.3 * p, sharpness: 0.3 + 0.5 * p)
        }
        beats.append(Beat(time: duration, intensity: 0.7, sharpness: 0.75))
        return beats
    }

    static let levelUp = [
        Beat(time: 0, intensity: 0.45, sharpness: 0.35), Beat(time: 0.09, intensity: 0.6, sharpness: 0.55),
        Beat(time: 0.18, intensity: 0.8, sharpness: 0.75), Beat(time: 0.3, intensity: 1, sharpness: 0.9),
    ]

    // A step or a level finished: a swell, a hit, and glitter falling after it.
    static let celebrate: [Beat] = {
        var beats = [
            Beat(time: 0, intensity: 0.3, sharpness: 0.15, duration: 0.18),
            Beat(time: 0.18, intensity: 0.55, sharpness: 0.3, duration: 0.18),
            Beat(time: 0.38, intensity: 1, sharpness: 0.55),
            Beat(time: 0.39, intensity: 0.7, sharpness: 0.2, duration: 0.35, fades: true),
        ]
        let glitter = [0.56, 0.63, 0.74, 0.8, 0.92, 1.05, 1.13, 1.3]
        for (i, t) in glitter.enumerated() {
            beats.append(Beat(time: t, intensity: 0.55 - 0.05 * Double(i), sharpness: i.isMultiple(of: 2) ? 1 : 0.75))
        }
        return beats
    }()
}

extension [Beat] {
    func shifted(by offset: Double) -> [Beat] {
        map { var b = $0; b.time += offset; return b }
    }
}
