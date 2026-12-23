import XCTest
@testable import Morph

final class MorphTests: XCTestCase {
    // MARK: The server's answers decode (recorded from the real API running on a test database)

    private func fixture<T: Decodable>(_ type: T.Type, _ name: String) throws -> T {
        let file = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("Fixtures/\(name).json")
        return try JSONDecoder.morph.decode(type, from: Data(contentsOf: file))
    }

    func testServerAnswersDecode() throws {
        XCTAssertEqual(try fixture(Me.self, "me").course?.id, "es_for_en")
        XCTAssertEqual(try fixture(CourseInfo.self, "course").tense("ind_present")?.targetName, "Presente")
        XCTAssertEqual(try fixture(Home.self, "home").journey.levels.count, 9)
        XCTAssertEqual(try fixture(Journey.self, "journey").activeStep?.id, "l1-ser-present")
        XCTAssertEqual(try fixture(StepPage.self, "step").step.tables.first?.rows.count, 5)
        XCTAssertFalse(try fixture(PracticeStart.self, "practice").items.isEmpty)
        XCTAssertTrue(try fixture(PracticeStart.self, "practice_sentences").items.contains { $0.kind == .sentence })
        XCTAssertEqual(try fixture(AnswerFeedback.self, "answer_wrong").verdict, .incorrect)
        XCTAssertEqual(try fixture(AnswerFeedback.self, "answer_sentence").corrected, "Mis padres son médicos.")
        _ = try fixture(MoreItems.self, "more")
        XCTAssertEqual(try fixture(SessionSummary.self, "finish").answered, 15)
        XCTAssertFalse(try fixture(SessionPage.self, "session").review.attempts.isEmpty)
        XCTAssertFalse(try fixture(ReviewPage.self, "review").sessions.isEmpty)
        XCTAssertEqual(try fixture(VerbList.self, "verbs").verbs.first?.infinitive, "ser")
        XCTAssertEqual(try fixture(VerbPage.self, "verb").tenses.count, 19)
        XCTAssertEqual(try fixture(VerbFeedback.self, "verb_answer").corrected, "son")
        XCTAssertEqual(try fixture(SentenceResult.self, "sentence").check?.verdict, .almost)
        XCTAssertEqual(try fixture(SentenceResult.self, "sentence_missing").missing, "son")
        _ = try fixture(ExampleSentence.self, "example")
        _ = try fixture(MoreCards.self, "cards")
    }

    func testChallengeOptionsGoBackUnchanged() throws {
        let challenge = try fixture(Challenge.self, "challenge")
        XCTAssertEqual(challenge.goal?.at, 5)
        let again = try JSONDecoder().decode(JSONValue.self, from: JSONEncoder().encode(challenge.options))
        XCTAssertEqual(again, challenge.options)
    }

    // MARK: Pages that answer late

    @MainActor func testALateAnswerDoesNotReplaceANewerOne() async throws {
        let app = AppModel()
        let old = try fixture(VerbList.self, "verbs")
        let new = VerbList(verbs: [], started: 7, mastered: 0, answered: 0, correct: 0)
        await app.load(\.verbs) {
            await app.load(\.verbs) { new }
            return old
        }
        XCTAssertEqual(app.verbs.value, new)
    }

    @MainActor func testALateFailureIsNotShownOverANewerPage() async throws {
        let app = AppModel()
        let new = try fixture(VerbList.self, "verbs")
        await app.load(\.verbs) { () async throws -> VerbList in
            await app.load(\.verbs) { new }
            throw APIError.offline
        }
        XCTAssertEqual(app.verbs.value, new)
        XCTAssertNil(app.verbs.error)
    }

    @MainActor func testClearedPagesStayCleared() async throws {
        let app = AppModel()
        let old = try fixture(VerbList.self, "verbs")
        await app.load(\.verbs) {
            app.handle(APIError.signedOut) // clears every page
            return old
        }
        XCTAssertNil(app.verbs.value)
        await app.load(\.verbs) { old }
        XCTAssertEqual(app.verbs.value, old)
    }

    // MARK: Listening

    @MainActor func testTappingAgainWhileStartingCancels() {
        let listener = Listener()
        listener.toggle(language: "es-MX") { _ in }
        XCTAssertTrue(listener.starting)
        listener.toggle(language: "es-MX") { _ in }
        XCTAssertFalse(listener.starting || listener.listening)
        listener.toggle(language: "es-MX") { _ in }
        listener.stop() // leaving the screen
        XCTAssertFalse(listener.starting || listener.listening)
    }

    // MARK: The word changing

    private func apply(_ diff: [DiffOp]) -> (before: String, after: String) {
        (diff.filter { $0.op != .insert }.map(\.char).joined(), diff.filter { $0.op != .delete }.map(\.char).joined())
    }

    func testDiffTurnsOneWordIntoTheOther() {
        for (a, b) in [("tener", "tuvieron"), ("esta", "está"), ("", "soy"), ("hablo", ""), ("son", "son"), ("mis padre", "Mis padres")] {
            let result = apply(CharDiff.between(a, b))
            XCTAssertEqual(result.before, a)
            XCTAssertEqual(result.after, b)
        }
    }

    // Fixtures/corrections.json is what the server's diffAnswer (src/domain/grading/diff.ts) gives for each pair.
    func testServerCorrectionsTurnTheAnswerIntoTheRightOne() throws {
        struct Correction: Decodable { let answer: String; let corrected: String; let diff: [ServerOp] }
        let all = try fixture([Correction].self, "corrections")
        XCTAssertTrue(all.contains { $0.diff.contains { $0.op == .accent } })
        for c in all {
            let changes = c.diff.changes(from: c.answer)
            let result = apply(changes)
            // Letters that only change case count as the same, and come in the corrected case.
            XCTAssertEqual(result.before.lowercased(), c.answer.lowercased())
            XCTAssertEqual(result.after, c.corrected)
            XCTAssertEqual(MorphScore(changes).changes.filter { $0.kind == .accent }.count, c.diff.filter { $0.op == .accent }.count, c.answer)
        }
    }

    func testAnAnswerMissingAnAccentDecodes() throws {
        XCTAssertEqual(try fixture(AnswerFeedback.self, "answer_accent").changes.filter { $0.op != .same }.map(\.char), ["a", "á"])
    }

    // MARK: Failed requests

    func testFailuresAreWrittenDownWithoutWhatWasSent() throws {
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("failures-\(UUID()).log")
        defer { try? FileManager.default.removeItem(at: file) }
        let log = FailureLog(file: file, keeping: 3)
        var request = URLRequest(url: URL(string: "https://morph.test/api/v1/verbs/detail?verb=secret")!)
        request.httpMethod = "POST"
        request.httpBody = Data("secret".utf8)
        log.note(request, URLError(.cancelled)) // a screen going away isn't a failure
        for _ in 0..<4 { log.note(request, URLError(.networkConnectionLost)) }
        log.note(request, HTTPURLResponse(url: request.url!, statusCode: 502, httpVersion: nil, headerFields: nil)!)
        let lines = try String(contentsOf: file, encoding: .utf8).split(separator: "\n")
        XCTAssertEqual(lines.count, 3)
        XCTAssertTrue(lines[0].hasSuffix("POST /api/v1/verbs/detail connection -1005"), "\(lines[0])")
        XCTAssertTrue(lines[2].hasSuffix("POST /api/v1/verbs/detail status 502"), "\(lines[2])")
    }

    func testAnAccentIsOneFlip() {
        let score = MorphScore(CharDiff.between("esta", "está"))
        XCTAssertEqual(score.changes.map(\.kind), [.accent])
        XCTAssertEqual(score.changes[0].ops.count, 2)
    }

    func testEveryChangedLetterIsPlayedOnceInOrder() {
        let diff = CharDiff.between("yo tieno que ir a la medico manana", "tengo que ir al médico mañana")
        let score = MorphScore(diff)
        XCTAssertEqual(score.changes.flatMap(\.ops).sorted(), diff.indices.filter { diff[$0].op != .same })
        XCTAssertEqual(score.changes.map(\.time), score.changes.map(\.time).sorted())
    }

    func testALongCorrectionStaysQuick() {
        let score = MorphScore(CharDiff.between(String(repeating: "a", count: 120), String(repeating: "b", count: 120)))
        XCTAssertLessThanOrEqual(score.verdictTime, MorphScore.leadIn + MorphScore.longestRun + 0.3)
    }

    // MARK: What it feels like

    func testEveryChangeIsFeltWhenItIsSeen() {
        let score = MorphScore(CharDiff.between("tenio", "tuvo"))
        let beats = HapticScore.morph(score, verdict: .incorrect)
        for change in score.changes {
            XCTAssertTrue(beats.contains { $0.duration == 0 && abs($0.time - change.time) < 0.001 })
        }
        XCTAssertTrue(beats.contains { abs($0.time - score.verdictTime) < 0.001 })
    }

    func testBeatsStayInRange() {
        let all = [HapticScore.celebrate, HapticScore.levelUp, HapticScore.heartbeat, HapticScore.failed, HapticScore.denied]
            + (0...30).map(HapticScore.run) + (0...3).map(HapticScore.tab)
            + [0, 0.1, 0.5, 1].map { HapticScore.fill(to: $0, over: 0.9) }
            + [Verdict.correct, .acceptable, .incorrect].map { HapticScore.morph(MorphScore(CharDiff.between("hable con el", "hablé con él")), verdict: $0) }
        for beats in all {
            for beat in beats {
                XCTAssertTrue((0...1).contains(beat.intensity) && (0...1).contains(beat.sharpness) && beat.time >= 0, "\(beat)")
            }
        }
    }

    // MARK: Text

    func testMarkedWordsAreFound() {
        XCTAssertEqual(RichText.parse("Use *ser*, not **estar**.").map(\.style), [.plain, .target, .plain, .bold, .plain])
        XCTAssertEqual(RichText.parse("2 * 3").map(\.text).joined(), "2 * 3")
    }

    func testMarkdownBlocks() {
        let blocks = RichText.blocks("Intro\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |")
        XCTAssertEqual(blocks, [.paragraph("Intro"), .bullets(["one", "two"]), .table(header: ["a", "b"], rows: [["1", "2"]])])
    }

    func testFramesAreFilled() {
        XCTAssertEqual(Frames.fill("Ayer {p} ___ · {P}", with: "ella"), "Ayer ella ___ · Ella")
        XCTAssertEqual(Frames.pick(["a", "b", "c"], key: "mxzer736-0"), Frames.pick(["a", "b", "c"], key: "mxzer736-0"))
    }
}
