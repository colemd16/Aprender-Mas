import SwiftUI

// The word on the screen, letter by letter. While it's being checked the letters breathe;
// then the wrong ones dissolve, the right ones drop in, and accents land. `Haptics` plays
// the same score at the same time.
struct MorphText: View {
    enum Stage: Equatable {
        case waiting(String)
        case morph([DiffOp], Verdict?)
    }

    let stage: Stage
    var size: CGFloat = 34
    var felt = true
    var settledColor: Color = .ink
    var onSettled: () -> Void = {}

    @Environment(\.accessibilityReduceMotion) private var still
    @State private var progress = Progress()
    @State private var bounce = 0

    // How far through which correction: progress through an earlier one counts for nothing.
    private struct Progress {
        var stage: Stage?
        var played = 0 // how many of the score's changes have happened
        var settled = false
    }

    private var played: Int { progress.stage == stage ? progress.played : 0 }
    private var settled: Bool { progress.stage == stage && progress.settled }

    private struct Letter: Identifiable {
        let id: String
        let char: String
        let index: Int
        var op = DiffOp.Op.same
        var accent = false
    }

    var body: some View {
        // Paused (and so free) except while letters are breathing.
        TimelineView(.animation(paused: !waiting || still)) { context in
            LetterFlow {
                ForEach(shown) { letter in
                    glyph(letter)
                        .offset(y: waiting && !still ? sin(context.date.timeIntervalSinceReferenceDate * 5.2 - Double(letter.index) * 0.55) * size * 0.07 : 0)
                        .animation(.spring(duration: 0.3), value: waiting)
                        .modifier(Hop(trigger: bounce, order: letter.index))
                        .transition(still ? .opacity : transition(letter))
                        .layoutValue(key: IsSpace.self, value: letter.char == " ")
                }
            }
        }
        .accessibilityElement()
        .accessibilityLabel(spoken)
        .task(id: stage) { await play() }
    }

    private var waiting: Bool { if case .waiting = stage { true } else { false } }

    private var spoken: String {
        switch stage {
        case .waiting(let text): text
        case .morph(let diff, _): diff.filter { $0.op != .delete }.map(\.char).joined()
        }
    }

    // Letters keep their identity from waiting into morphing, so the word changes where it stands.
    private var shown: [Letter] {
        switch stage {
        case .waiting(let text):
            return text.enumerated().map { Letter(id: "was\($0)", char: String($1), index: $0) }
        case .morph(let diff, _):
            let score = MorphScore(diff)
            var change: [Int: (Int, Bool)] = [:]
            for (n, c) in score.changes.enumerated() { for op in c.ops { change[op] = (n, c.kind == .accent) } }
            var old = 0
            return diff.enumerated().compactMap { i, op in
                let letter = Letter(id: op.op == .insert ? "new\(i)" : "was\(old)", char: op.char, index: i, op: op.op, accent: change[i]?.1 ?? false)
                if op.op != .insert { old += 1 }
                let done = (change[i]?.0 ?? 0) < played
                if op.op == .delete, done { return nil }
                if op.op == .insert, !done { return nil }
                return letter
            }
        }
    }

    private func color(_ letter: Letter) -> Color {
        guard case .morph(_, let verdict) = stage else { return .inkMuted }
        switch letter.op {
        case .insert: return settled && verdict?.isRight != false && !letter.accent ? settledColor : letter.accent ? .note : .right
        case .delete: return .wrong
        case .same: return settled && verdict == .correct ? .right : settledColor
        }
    }

    private func glyph(_ letter: Letter) -> some View {
        Text(verbatim: letter.char == " " ? "\u{00a0}" : letter.char)
            .font(.word(size, .bold))
            .foregroundStyle(color(letter))
            .animation(.smooth(duration: 0.3), value: settled)
            .animation(.smooth(duration: 0.2), value: waiting)
    }

    private func transition(_ letter: Letter) -> AnyTransition {
        switch (letter.op, letter.accent) {
        case (.insert, true): .asymmetric(insertion: .modifier(active: Flip(angle: -90), identity: Flip(angle: 0)), removal: .identity)
        case (.delete, true): .asymmetric(insertion: .identity, removal: .opacity.animation(.easeOut(duration: 0.08)))
        case (.insert, false): .asymmetric(insertion: .modifier(active: Drop(up: size * 0.7), identity: Drop(up: 0)), removal: .identity)
        case (.delete, false): .asymmetric(insertion: .identity, removal: .modifier(active: Dissolve(gone: true), identity: Dissolve(gone: false)))
        default: .identity
        }
    }

    private func play() async {
        progress = Progress(stage: stage)
        guard case .morph(let diff, let verdict) = stage else { return }
        let score = MorphScore(diff)
        let clock = ContinuousClock()
        if felt { Haptics.shared.perform(HapticScore.morph(score, verdict: verdict)) }
        let start = clock.now
        if still {
            withAnimation(.smooth) { progress.played = score.changes.count }
        } else {
            for (n, change) in score.changes.enumerated() {
                // Sleeping until a moment, not for a while, so the letters never drift from the taps.
                try? await clock.sleep(until: start + .seconds(change.time), tolerance: .zero)
                if Task.isCancelled { return }
                withAnimation(.spring(duration: 0.32, bounce: change.kind == .remove ? 0 : 0.5)) { progress.played = n + 1 }
            }
        }
        try? await clock.sleep(until: start + .seconds(score.verdictTime), tolerance: .zero)
        if Task.isCancelled { return }
        progress.settled = true
        if verdict?.isRight == true, !still { bounce += 1 }
        onSettled()
    }
}

private struct Drop: ViewModifier {
    let up: CGFloat
    func body(content: Content) -> some View {
        content.offset(y: -up).scaleEffect(up == 0 ? 1 : 1.35).opacity(up == 0 ? 1 : 0)
    }
}

private struct Dissolve: ViewModifier {
    let gone: Bool
    func body(content: Content) -> some View {
        content.blur(radius: gone ? 7 : 0).scaleEffect(gone ? 0.4 : 1).offset(y: gone ? 12 : 0).opacity(gone ? 0 : 1)
    }
}

private struct Flip: ViewModifier {
    let angle: Double
    func body(content: Content) -> some View { content.rotation3DEffect(.degrees(angle), axis: (x: 1, y: 0, z: 0)).opacity(angle == 0 ? 1 : 0) }
}

// A right answer hops, one letter after another.
private struct Hop: ViewModifier {
    let trigger: Int
    let order: Int
    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: 0.0, trigger: trigger) { view, y in view.offset(y: y) } keyframes: { _ in
            KeyframeTrack {
                LinearKeyframe(0, duration: 0.001 + min(0.5, Double(order) * 0.025))
                CubicKeyframe(-9, duration: 0.12)
                SpringKeyframe(0, duration: 0.35, spring: .bouncy)
                CubicKeyframe(0, duration: 0.12) // the spring is cut short of home, and would stay there
            }
        }
    }
}

private struct IsSpace: LayoutValueKey { static let defaultValue = false }

// Letters set tight, breaking lines only between words.
private struct LetterFlow: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(subviews, proposal.width ?? .infinity).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (view, spot) in zip(subviews, arrange(subviews, bounds.width).spots) {
            view.place(at: CGPoint(x: bounds.minX + spot.x, y: bounds.minY + spot.y), proposal: .unspecified)
        }
    }

    private func arrange(_ subviews: Subviews, _ width: CGFloat) -> (size: CGSize, spots: [CGPoint]) {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        var spots = Array(repeating: CGPoint.zero, count: sizes.count)
        let line = sizes.map(\.height).max() ?? 0
        var x: CGFloat = 0, y: CGFloat = 0, widest: CGFloat = 0, i = 0
        while i < sizes.count {
            var end = i
            if subviews[i][IsSpace.self] { end = i + 1 } else { while end < sizes.count, !subviews[end][IsSpace.self] { end += 1 } }
            let word = sizes[i..<end].reduce(0) { $0 + $1.width }
            if x > 0, x + word > width + 0.5, !subviews[i][IsSpace.self] { x = 0; y += line }
            for n in i..<end {
                // A single word wider than the screen breaks where it must.
                if x > 0, x + sizes[n].width > width + 0.5, !subviews[n][IsSpace.self] { x = 0; y += line }
                spots[n] = CGPoint(x: x, y: y)
                x += sizes[n].width
                if !subviews[n][IsSpace.self] { widest = max(widest, x) }
            }
            i = end
        }
        return (CGSize(width: widest, height: sizes.isEmpty ? 0 : y + line), spots)
    }
}

// A word that keeps changing into its other forms on its own, and changes under your
// finger when you tap it: the app's haptics, to play with.
struct WordToy: View {
    let words: [String]
    var size: CGFloat = 44
    var color = Color.ink
    @State private var at = 0
    @State private var diff: [DiffOp] = []
    @State private var tapped = false

    var body: some View {
        Button {
            tapped = true
            next()
        } label: {
            MorphText(stage: .morph(diff, nil), size: size, felt: tapped, settledColor: color)
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityHint(tr("Changes into another form", "Cambia a otra forma"))
        .onAppear { if diff.isEmpty, let first = words.first { diff = CharDiff.between(first, first) } }
        .task(id: at) {
            // Left alone, it moves on every few seconds, silently.
            try? await Task.sleep(for: .seconds(3.2))
            guard !Task.isCancelled else { return }
            tapped = false
            next()
        }
    }

    private func next() {
        guard words.count > 1 else { return }
        let from = words[at % words.count]
        at += 1
        diff = CharDiff.between(from, words[at % words.count])
    }
}
