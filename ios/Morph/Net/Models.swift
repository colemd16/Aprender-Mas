import Foundation

// What the server sends (see src/app/api/v1 in this repository).

enum Lang: String, Codable, Hashable, CaseIterable {
    case en, es
    var hello: String { self == .en ? "Hello" : "Hola" }
}

struct Me: Codable, Equatable {
    struct Course: Codable, Equatable { let id: String; let from: Lang; let to: Lang; let available: Bool }
    let email: String?
    let nativeLanguage: Lang?
    let languages: [Lang]
    let activeLanguage: Lang?
    let country: String?
    let avatarUrl: String?
    let course: Course?
    let courses: [Course]
    let countries: [String]
    let suggestedCountries: [String: [String]]
}

struct CourseInfo: Codable, Equatable {
    struct Group: Codable, Equatable { let title: String; let tenses: [String] }
    struct Example: Codable, Equatable { let target: String; let native: String }
    struct Guide: Codable, Equatable { let when: [String]; let signals: [String]; let build: String; let example: Example; let frames: [String] }
    struct TaughtIn: Codable, Equatable { let stepId: String; let title: String; let level: Int }
    struct Tense: Codable, Equatable, Identifiable {
        let id: String; let name: String; let targetName: String; let guide: Guide?; let taughtIn: TaughtIn?
    }
    struct Greeting: Codable, Equatable { let hello: String; let morning: String; let afternoon: String; let evening: String }
    struct Tick: Codable, Equatable { let verb: String; let form: String }
    struct Voice: Codable, Equatable {
        let exact: String; let typeHere: String; let listening: String; let askExample: String; let speech: String
        let greeting: Greeting; let whatToday: String; let ticker: [Tick]; let conjugate: String; let writeSentence: String; let verbMark: String
    }
    struct Rules: Codable, Equatable {
        let checkpointSize: Int; let checkpointPass: Double; let solidCorrect: Int; let solidStreak: Int
        let verbLevels: [VerbLevel]; let goalMaxVerbs: Int; let maxFollowUps: Int; let maxQuestionLength: Int
    }
    let id: String
    let from: Lang
    let to: Lang
    let defaultTense: String
    let searchExample: String
    let taught: [String]
    let groups: [Group]
    let tenses: [Tense]
    let voice: Voice
    let rules: Rules

    func tense(_ id: String) -> Tense? { tenses.first { $0.id == id } }
}

struct VerbLevel: Codable, Equatable, Hashable { let at: Int; let name: String }

extension [VerbLevel] {
    func reached(by correct: Int) -> VerbLevel? { last { correct >= $0.at } }
    func next(after correct: Int) -> VerbLevel? { first { correct < $0.at } }
}

// MARK: Journey

struct Level: Codable, Equatable, Identifiable {
    enum State: String, Codable { case done, current, locked }
    let id: Int; let title: String; let summary: String; let state: State
}

enum StepKind: String, Codable { case learn, checkpoint }

struct JourneyStep: Codable, Equatable, Identifiable {
    enum State: String, Codable { case done, active, upcoming }
    let id: String; let levelId: Int; let position: Int; let title: String; let kind: StepKind
    let formSkills: Int; let usageSkills: Int; let state: State; let skillCount: Int
}

struct Journey: Codable, Equatable {
    let levels: [Level]
    let currentLevel: Level?
    let viewedLevel: Level?
    let steps: [JourneyStep]
    let activeStep: JourneyStep?
    let totalSkills: Int
    let solidSkills: Int
    let reviewsDue: Int
    let activeStepSolid: Int
    let sessionsByStep: [String: Int]
}

struct VerbTotals: Codable, Equatable { let total: Int; let started: Int; let mastered: Int; let answered: Int; let correct: Int }
struct Home: Codable, Equatable { let journey: Journey; let verbs: VerbTotals }

enum SessionKind: String, Codable { case learn, review, checkpoint }

struct SessionRow: Codable, Equatable, Identifiable {
    let id: String; let kind: SessionKind; let stepTitle: String?; let levelId: Int?
    let startedAt: Date; let lastAnswerAt: Date?; let answered: Int; let correct: Int
    var minutes: Int { max(1, Int(((lastAnswerAt ?? startedAt).timeIntervalSince(startedAt) / 60).rounded())) }
}

struct SkillState: Codable, Equatable, Identifiable { let id: String; let title: String; let needed: Int; let solid: Bool }

struct StepPage: Codable, Equatable {
    struct Cell: Codable, Equatable { let form: String; let alternates: [String]; let irregular: Bool }
    struct Row: Codable, Equatable { let label: String; let cells: [Cell?] }
    struct Table: Codable, Equatable, Identifiable {
        let tenseId: String; let title: String; let example: String?; let columns: [String]; let rows: [Row]; let hasIrregular: Bool
        var id: String { tenseId + columns.joined() }
    }
    struct Step: Codable, Equatable {
        let id: String; let title: String; let kind: StepKind; let position: Int; let levelId: Int; let levelTitle: String
        let conceptTitle: String?; let conceptSummary: String?; let explanation: String?
        let state: JourneyStep.State; let isFinalLevel: Bool; let learnStepCount: Int; let levelSteps: [String]
        let formSkillCount: Int; let usageSkills: [String]; let tables: [Table]
    }
    let step: Step
    let sessions: [SessionRow]
    let skills: [SkillState]
}

struct UpNext: Codable, Equatable { let id: String; let title: String; let kind: StepKind; let levelId: Int; let position: Int }

// MARK: Practice

struct Progress: Codable, Equatable { let solid: Int; let total: Int; let needed: Int }

struct PracticeItem: Codable, Equatable, Identifiable {
    enum Kind: String, Codable { case form, sentence }
    var key: String
    let kind: Kind
    let skillId: String?
    // A single form…
    let infinitive: String?; let gloss: String?; let tense: String?; let tenseExample: String?; let person: String?
    // …or a whole sentence.
    let exerciseId: String?; let prompt: String?; let hints: [String: String]?
    var id: String { key }
}

struct PracticeStart: Codable, Equatable {
    let sessionId: String; let kind: SessionKind; let stepId: String?; let stepTitle: String; let levelId: Int?
    let items: [PracticeItem]; let progress: Progress?
}

struct MoreItems: Codable { let items: [PracticeItem] }

struct AnswerBody: Encodable {
    struct Item: Encodable { let kind: PracticeItem.Kind; let skillId: String?; let exerciseId: String? }
    let item: Item; let prompt: String; let answer: String; let inputMode: String; let responseMs: Double
}

struct Mistake: Codable, Equatable { let label: String; let explanation: String; let counts: Bool }

struct AnswerFeedback: Codable, Equatable {
    struct StepCompleted: Codable, Equatable { let title: String; let next: UpNext? }
    let attemptId: String; let verdict: Verdict; let answer: String; let corrected: String; let diff: [ServerOp]
    let errors: [Mistake]; let tip: String?; let newlySolid: [String]; let progress: Progress?; let stepCompleted: StepCompleted?
    var changes: [DiffOp] { diff.changes(from: answer) }
}

struct SessionSummary: Codable, Equatable {
    struct Checkpoint: Codable, Equatable { let score: Double; let passed: Bool; let nextLevelUnlocked: Bool }
    let answered: Int; let correct: Int; let skills: [SkillState]; let checkpoint: Checkpoint?; let stepComplete: Bool; let upNext: UpNext?
}

struct FollowUp: Codable, Equatable { let question: String; let answer: String }

struct SessionPage: Codable, Equatable {
    struct Checkpoint: Codable, Equatable { let passed: Bool }
    struct Attempt: Codable, Equatable, Identifiable {
        let id: String; let kind: PracticeItem.Kind; let prompt: String; let answer: String; let corrected: String; let verdict: Verdict
        let inputMode: String; let tip: String?; let diff: [ServerOp]; let errors: [Mistake]; let followUps: [FollowUp]
        var changes: [DiffOp] { diff.changes(from: answer) }
    }
    struct Review: Codable, Equatable {
        let id: String; let kind: SessionKind; let stepId: String?; let startedAt: Date; let stepTitle: String?; let levelId: Int?
        let minutes: Int; let answered: Int; let correct: Int; let checkpoint: Checkpoint?; let attempts: [Attempt]
    }
    let review: Review
    let upNext: UpNext?
}

struct ReviewPage: Codable, Equatable { let reviewsDue: Int; let activeStep: JourneyStep?; let sessions: [SessionRow] }

// MARK: Verbs

struct VerbItem: Codable, Equatable, Identifiable, Hashable {
    let infinitive: String; let gloss: String; let common: Bool; let irregular: Bool; let reflexive: Bool; let started: Bool
    let level: VerbLevel?; let share: Double
    var id: String { infinitive }
}

struct VerbList: Codable, Equatable { let verbs: [VerbItem]; let started: Int; let mastered: Int; let answered: Int; let correct: Int }

struct VerbPage: Codable, Equatable {
    struct Tense: Codable, Equatable, Identifiable {
        let tenseId: String; let meaning: String?; let name: String; let targetName: String; let irregular: Bool; let correct: Int; let level: VerbLevel?
        var id: String { tenseId }
    }
    let infinitive: String; let gloss: String; let irregular: Bool; let tenses: [Tense]; let level: VerbLevel?; let share: Double
}

// What a challenge is made of. Doubles as the last one set up, kept on the phone.
struct ChallengeSetup: Codable, Hashable {
    var verbs: [String]?
    var set: String?
    var tenses: [String]
    var goal: Int?
}

struct VerbCard: Codable, Equatable, Identifiable {
    let key: String; let infinitive: String; let gloss: String; let tenseId: String; let tenseName: String; let person: String
    let impersonal: Bool; let personLabel: String; let meaning: String; let frame: String?; let correct: Int
    var id: String { key }
    var countKey: String { "\(infinitive)|\(tenseId)" }
    var ref: CardRef { CardRef(infinitive: infinitive, tenseId: tenseId, person: person, impersonal: impersonal) }
}

struct CardRef: Codable, Equatable { let infinitive: String; let tenseId: String; let person: String; let impersonal: Bool }

struct Goal: Codable, Equatable {
    struct Item: Codable, Equatable {
        let infinitive: String; let tenseId: String; let name: String; let correct: Int
        var countKey: String { "\(infinitive)|\(tenseId)" }
    }
    let at: Int; let name: String; let verbs: [String]; let items: [Item]
}

struct Challenge: Codable, Equatable { let options: JSONValue; let cards: [VerbCard]; let goal: Goal? }
struct CardsBody: Encodable { let options: JSONValue; let previous: CardRef? }
struct MoreCards: Codable { let cards: [VerbCard] }

struct VerbFeedback: Codable, Equatable {
    struct Note: Codable, Equatable { let label: String; let explanation: String }
    let verdict: Verdict; let answer: String; let corrected: String; let diff: [ServerOp]; let note: Note?
    let correct: Int; let tenseLevelUp: String?; let verbLevelUp: String?
    var changes: [DiffOp] { diff.changes(from: answer) }
}

struct SentenceResult: Codable, Equatable {
    struct Check: Codable, Equatable {
        enum Verdict: String, Codable { case natural, almost, off }
        let sentence: String; let diff: [ServerOp]; let verdict: Verdict; let corrected: String
        let formNote: String?; let notes: [String]; let translation: String?
        var changes: [DiffOp] { diff.changes(from: sentence) }
    }
    let missing: String?
    let check: Check?
}

struct ExampleSentence: Codable, Equatable, Hashable { let sentence: String; let translation: String }

// Handed back to the server just as it came.
indirect enum JSONValue: Codable, Equatable, Sendable {
    case null, bool(Bool), number(Double), string(String), array([JSONValue]), object([String: JSONValue])

    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if c.decodeNil() { self = .null }
        else if let v = try? c.decode(Bool.self) { self = .bool(v) }
        else if let v = try? c.decode(Double.self) { self = .number(v) }
        else if let v = try? c.decode(String.self) { self = .string(v) }
        else if let v = try? c.decode([JSONValue].self) { self = .array(v) }
        else { self = .object(try c.decode([String: JSONValue].self)) }
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        switch self {
        case .null: try c.encodeNil()
        case .bool(let v): try c.encode(v)
        case .number(let v): try c.encode(v)
        case .string(let v): try c.encode(v)
        case .array(let v): try c.encode(v)
        case .object(let v): try c.encode(v)
        }
    }
}

extension JSONDecoder {
    // Dates as JavaScript writes them: 2026-12-23T00:42:06.068Z.
    static let morph: JSONDecoder = {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { d in
            let text = try d.singleValueContainer().decode(String.self)
            let format = ISO8601DateFormatter()
            format.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let date = format.date(from: text) { return date }
            format.formatOptions = [.withInternetDateTime]
            if let date = format.date(from: text) { return date }
            throw DecodingError.dataCorrupted(.init(codingPath: d.codingPath, debugDescription: "Not a date: \(text)"))
        }
        return decoder
    }()
}
