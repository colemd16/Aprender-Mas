import SwiftUI

// A practice session, question by question.
@MainActor @Observable
final class PracticeModel {
    enum Phase: Equatable {
        case preparing
        case broken(String)
        case answering
        case grading
        case feedback(AnswerFeedback)
        case finishing
        case done(SessionSummary)
    }

    private static let retryAfter = 3 // a missed item comes back this many questions later

    let stepId: String
    private(set) var session: PracticeStart?
    private(set) var queue: [PracticeItem] = []
    private(set) var index = 0
    private(set) var phase = Phase.preparing
    private(set) var progress: Progress?
    private(set) var stepDone: AnswerFeedback.StepCompleted?
    private(set) var loadingMore = false
    private(set) var problem: String?
    private(set) var mistakes = 0
    var answer = ""
    var spoken = false

    @ObservationIgnored private var untilComplete = false
    @ObservationIgnored private var startNeeded = 0
    @ObservationIgnored private var batches = 0
    @ObservationIgnored private var left = false
    @ObservationIgnored private var shownAt = Date.now
    @ObservationIgnored private let onError: (Error) -> Void

    init(stepId: String, onError: @escaping (Error) -> Void) {
        self.stepId = stepId
        self.onError = onError
    }

    var item: PracticeItem? { queue.indices.contains(index) ? queue[index] : nil }
    var isLast: Bool { index >= queue.count - 1 }
    var busy: Bool { phase == .grading || phase == .finishing || loadingMore }
    var kind: SessionKind { session?.kind ?? .learn }

    // A learn session on an unfinished step runs until the step is complete, so progress is
    // answers toward that (a miss can add some back). Otherwise it's a fixed set of questions.
    var toGo: Int? { untilComplete ? progress?.needed : nil }
    var share: Double {
        if let toGo { return min(1, max(0, Double(startNeeded - toGo) / Double(max(1, startNeeded)))) }
        return Double(answered) / Double(max(1, queue.count))
    }
    // A checkpoint left before its last answer is thrown away: the server won't score or save it.
    var atStake: Bool { kind == .checkpoint && item != nil && answered < queue.count }
    var answered: Int { if case .feedback = phase { index + 1 } else { index } }
    var counter: String {
        if let toGo { return toGo == 0 ? tr("done", "listo") : tr("\(toGo) to go", "faltan \(toGo)") }
        return "\(min(answered, queue.count))/\(queue.count)"
    }

    var nextLabel: String {
        if stepDone != nil { return tr("See summary", "Ver resumen") }
        return isLast && !untilComplete ? tr("See results", "Ver resultados") : tr("Next", "Siguiente")
    }

    func start() async {
        phase = .preparing
        index = 0
        answer = ""
        spoken = false
        stepDone = nil
        problem = nil
        left = false
        do {
            let session: PracticeStart = try await API.shared.post("/api/v1/steps/\(stepId)/practice")
            self.session = session
            queue = session.items
            progress = session.progress
            startNeeded = session.progress?.needed ?? 0
            untilComplete = session.kind == .learn && startNeeded > 0
            shownAt = .now
            phase = .answering
        } catch where error.isCancellation {
        } catch {
            onError(error)
            phase = .broken(error.text)
        }
    }

    func submit() async {
        let text = answer.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let item, let session, !text.isEmpty, phase == .answering else { return }
        problem = nil
        phase = .grading
        Haptics.shared.play(HapticScore.send)
        Haptics.shared.startHeartbeat()
        let prompt = item.kind == .form ? [item.infinitive, item.tense, item.person].compactMap(\.self).joined(separator: " · ") : item.prompt ?? ""
        do {
            let feedback: AnswerFeedback = try await API.shared.post("/api/v1/sessions/\(session.sessionId)/answers", AnswerBody(
                item: .init(kind: item.kind, skillId: item.kind == .form ? item.skillId : nil, exerciseId: item.exerciseId),
                prompt: prompt, answer: text, inputMode: spoken ? "spoken" : "typed", responseMs: Date.now.timeIntervalSince(shownAt) * 1000
            ))
            Haptics.shared.stopHeartbeat()
            phase = .feedback(feedback)
            if let progress = feedback.progress { self.progress = progress }
            if let done = feedback.stepCompleted { stepDone = done }
            // A miss comes back a few questions later (once), so it's practiced again in the same session.
            if feedback.verdict == .incorrect, session.kind != .checkpoint, !item.key.hasSuffix("·again") {
                var again = item
                again.key += "·again"
                queue.insert(again, at: min(index + 1 + Self.retryAfter, queue.count))
            }
        } catch {
            Haptics.shared.stopHeartbeat()
            onError(error)
            Haptics.shared.play(HapticScore.failed)
            problem = error.text
            mistakes += 1
            phase = .answering
        }
    }

    func next() async {
        guard case .feedback = phase, !loadingMore else { return }
        Haptics.shared.hush()
        // The step just became complete: that's the end of the session.
        if stepDone != nil || (isLast && !untilComplete) { return await finish() }
        guard isLast, let session else { return advance() }
        loadingMore = true
        let more: MoreItems? = try? await API.shared.post("/api/v1/sessions/\(session.sessionId)/more")
        loadingMore = false
        guard let items = more?.items, !items.isEmpty else { return await finish() }
        batches += 1
        queue += items.map { var item = $0; item.key = "\(batches):\(item.key)"; return item }
        advance()
    }

    private func advance() {
        index += 1
        answer = ""
        spoken = false
        shownAt = .now
        phase = .answering
    }

    func finish() async {
        guard let session else { return }
        let before = phase
        phase = .finishing
        do {
            phase = .done(try await API.shared.post("/api/v1/sessions/\(session.sessionId)/finish"))
        } catch {
            onError(error)
            problem = error.text
            phase = before
            Haptics.shared.play(HapticScore.failed)
        }
    }

    // Closes the session without waiting around for its summary.
    func leave() {
        Haptics.shared.stopHeartbeat()
        guard let session, !left else { return }
        if case .done = phase { return }
        left = true
        Task { let _: SessionSummary? = try? await API.shared.post("/api/v1/sessions/\(session.sessionId)/finish") }
    }
}
