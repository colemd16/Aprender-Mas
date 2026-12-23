import Foundation

// The interface follows the language the learner speaks, not the phone's: someone who
// speaks Spanish learns English in Spanish. The two versions sit side by side.
enum Tongue {
    private static let key = "tongue"
    nonisolated(unsafe) static var current: Lang = {
        if let saved = UserDefaults.standard.string(forKey: key).flatMap(Lang.init) { return saved }
        return Locale.preferredLanguages.first?.hasPrefix("es") == true ? .es : .en
    }() {
        didSet { UserDefaults.standard.set(current.rawValue, forKey: key) }
    }

    static var locale: Locale { Locale(identifier: current == .es ? "es_MX" : "en_US") }
}

func tr(_ en: String, _ es: String) -> String { Tongue.current == .es ? es : en }

func count(_ n: Int, _ en: (String, String), _ es: (String, String)) -> String {
    "\(n) " + (Tongue.current == .es ? (n == 1 ? es.0 : es.1) : (n == 1 ? en.0 : en.1))
}

extension Lang {
    // Its name, as the learner writes it.
    var name: String { self == .en ? tr("English", "Inglés") : tr("Spanish", "Español") }
    // Mid-sentence: Spanish doesn't capitalize languages.
    var inText: String { Tongue.current == .es ? name.lowercased() : name }
}

enum Words {
    static func skills(_ n: Int) -> String { count(n, ("skill", "skills"), ("habilidad", "habilidades")) }
    static func verbs(_ n: Int) -> String { count(n, ("verb", "verbs"), ("verbo", "verbos")) }
    static func tenses(_ n: Int) -> String { count(n, ("tense", "tenses"), ("tiempo", "tiempos")) }
    static func reviewsDue(_ n: Int) -> String { count(n, ("review due", "reviews due"), ("repaso pendiente", "repasos pendientes")) }
    static func level(_ name: String?) -> String {
        guard let name else { return tr("New", "Nuevo") }
        let es = ["Started": "Iniciado", "Familiar": "Familiar", "Comfortable": "Cómodo", "Strong": "Fuerte", "Mastered": "Dominado"]
        return tr(name, es[name] ?? name)
    }
}

enum Country {
    static func name(_ code: String) -> String { Tongue.locale.localizedString(forRegionCode: code) ?? code }
    static func flag(_ code: String) -> String {
        code.uppercased().unicodeScalars.compactMap { UnicodeScalar(127_397 + $0.value) }.map(String.init).joined()
    }
}
