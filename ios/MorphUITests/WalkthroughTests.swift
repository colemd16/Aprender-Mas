import XCTest

// Walks through the app against ios/mock-server.mjs (start it first), saving a picture of
// each screen. Set MORPH_SHOTS (TEST_RUNNER_MORPH_SHOTS for xcodebuild) to also write them to a folder.
final class WalkthroughTests: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = ["-server", "http://localhost:4010", "-tongue", "en", "-AppleLanguages", "(en)"]
    }

    private func shot(_ name: String) {
        let picture = XCUIScreen.main.screenshot()
        let attachment = XCTAttachment(screenshot: picture)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
        if let folder = ProcessInfo.processInfo.environment["MORPH_SHOTS"] {
            try? picture.pngRepresentation.write(to: URL(fileURLWithPath: folder).appendingPathComponent("\(name).png"))
        }
    }

    private func see(_ element: XCUIElement, _ seconds: TimeInterval = 10, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertTrue(element.waitForExistence(timeout: seconds), "Missing \(element)", file: file, line: line)
    }

    private func button(_ label: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch }
    private func text(_ label: String) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch }

    // The tab bar can list each of its buttons twice.
    private func tab(_ name: String) -> XCUIElement { app.tabBars.buttons[name].firstMatch }

    // Taps the keys on screen. `typeText` hides the keyboard for a moment, which a person's typing doesn't.
    private func press(_ word: String) {
        for letter in word { app.keyboards.keys[String(letter)].tap() }
        app.keyboards.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'go' OR label CONTAINS[c] 'return' OR identifier CONTAINS[c] 'go' OR identifier CONTAINS[c] 'return'")).firstMatch.tap()
    }

    private func signIn() {
        app.launch()
        let email = app.textFields.firstMatch
        if email.waitForExistence(timeout: 5) {
            email.tap()
            email.typeText("someone@example.com")
            let password = app.secureTextFields.firstMatch
            password.tap()
            password.typeText("secret\n")
        }
        see(tab("Journey"), 30)
    }

    func test1SignIn() {
        app.launch()
        if tab("Journey").waitForExistence(timeout: 4) { return } // still signed in from another run
        see(app.textFields.firstMatch)
        sleep(1)
        shot("01-sign-in")
        app.textFields.firstMatch.tap()
        app.textFields.firstMatch.typeText("someone@example.com")
        app.secureTextFields.firstMatch.tap()
        app.secureTextFields.firstMatch.typeText("wrong\n")
        see(text("don't match"))
        sleep(1) // the form shakes first
        shot("02-sign-in-wrong")
        // Signed in, but nothing loads after it: that has to be said too.
        let password = app.secureTextFields.firstMatch
        password.tap()
        password.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 8) + "broken\n")
        see(text("having trouble"))
        password.tap()
        password.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 8) + "secret\n")
        see(tab("Journey"), 30)
        // Still signed in the next time it opens. (Needs a signed build: without one there's no Keychain.)
        app.terminate()
        app.launch()
        see(tab("Journey"), 30)
    }

    func test2Tabs() {
        signIn()
        see(button("Continue"))
        sleep(1)
        shot("03-home")
        tab("Journey").tap()
        see(button("Keep going"))
        sleep(1)
        shot("04-journey")
        button("Ser in the present").tap()
        see(text("Identity, origin"))
        sleep(1)
        shot("05-step")
        app.swipeUp()
        shot("06-step-forms")
        tab("Verbs").tap()
        see(text("ser"))
        sleep(1)
        shot("07-verbs")
        tab("Review").tap()
        see(text("Past sessions"))
        sleep(1)
        shot("08-review")
        button("15").tap()
        see(text("You") .exists ? text("You") : text("right"))
        sleep(1)
        shot("09-session")
    }

    func test3Practice() {
        signIn()
        see(button("Continue"))
        button("Continue").tap()
        let answer = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Your answer in Spanish'")).firstMatch
        see(answer)
        sleep(1)
        shot("10-question")
        answer.typeText("Mis padres estan doctores")
        app.buttons["ñ"].tap()
        answer.typeText(XCUIKeyboardKey.delete.rawValue)
        button("Check answer").tap()
        usleep(900_000)
        shot("11-checking")
        usleep(1_200_000)
        shot("12-changing")
        see(button("Next"))
        see(text("Ser vs estar"))
        sleep(1)
        shot("13-corrected")
        let ask = app.textFields.firstMatch
        ask.tap()
        ask.typeText("why?\n")
        see(text("professions always"))
        sleep(1)
        shot("14-tutor")
        button("Next").tap()
        see(answer)
        answer.typeText("eres\n")
        see(text("Exacto"), 8)
        sleep(1)
        shot("15-right")
        button("End session").tap()
        see(text("Step complete"))
        sleep(3)
        shot("16-summary")
        button("Done").tap()
        see(button("Continue"))
    }

    func test4Verbs() {
        signIn()
        tab("Verbs").tap()
        see(button("Set up a practice"))
        button("Set up a practice").tap()
        see(text("Which verbs?"))
        sleep(1)
        shot("17-setup-verbs")
        if !app.buttons["Next"].isEnabled { button("ser").tap() }
        app.buttons["Next"].tap()
        see(text("Which tenses?"))
        sleep(1)
        shot("18-setup-tenses")
        app.buttons["Next"].tap()
        see(text("How far?"))
        sleep(1)
        shot("19-setup-goal")
        app.buttons["Start"].tap()
        let answer = app.textFields.firstMatch
        see(answer)
        see(app.keyboards.firstMatch)
        sleep(1)
        shot("20-challenge")
        press("zoy")
        see(text("Irregular form"))
        sleep(1)
        shot("21-challenge-wrong")
        press("")
        sleep(1)
        press("soy")
        see(text("Present: Started"))
        XCTAssertTrue(app.keyboards.firstMatch.exists, "The keyboard should stay up between cards")
        shot("22-challenge-right")
        sleep(1)
        button("in a sentence").tap()
        see(button("Show me an example"))
        sleep(1)
        shot("23-sentence")
    }

    func test6Checkpoint() {
        signIn()
        see(button("Continue"))
        button("Continue").tap()
        let answer = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Your answer in Spanish'")).firstMatch
        see(answer)
        answer.typeText("eres\n")
        see(button("Next"))
        button("End session").tap()
        see(button("Take the checkpoint"))
        button("Take the checkpoint").tap()
        see(button("Start checkpoint"))
        button("Start checkpoint").tap()
        see(answer)
        answer.typeText("eres\n")
        see(button("Next"))
        // One right out of one isn't a pass: leaving asks first, and staying changes nothing.
        button("End session").tap()
        see(text("Leave the checkpoint?"))
        sleep(1)
        shot("26-leave-checkpoint")
        app.alerts.buttons["Keep going"].tap()
        see(button("Next"))
        button("Next").tap()
        see(answer)
        see(app.keyboards.firstMatch)
        // Asked in the middle of a question, the keyboard comes back for the rest of the answer.
        answer.typeText("so")
        button("End session").tap()
        see(text("Leave the checkpoint?"))
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 5))
        app.alerts.buttons["Keep going"].tap()
        see(app.keyboards.firstMatch)
        XCTAssertEqual(answer.value as? String, "so")
        sleep(1)
        shot("27-kept-going")
        button("End session").tap()
        see(text("Leave the checkpoint?"))
        app.alerts.buttons["Leave"].tap()
        see(button("Start checkpoint"))
        XCTAssertFalse(text("Checkpoint passed").exists)
    }

    // A missing accent is a step of its own in a correction, in practice and in past sessions.
    func test7Accents() {
        signIn()
        tab("Review").tap()
        see(text("Past sessions"))
        button("15").tap()
        see(button("Ella esta en casa, corrected to Ella está en casa"))
        shot("28-accent-in-session")
        app.terminate()
        app.launch()
        see(button("Continue"), 30)
        button("Continue").tap()
        let answer = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Your answer in Spanish'")).firstMatch
        see(answer)
        answer.tap()
        answer.typeText("Ella esta en casa")
        button("Check answer").tap()
        see(text("Watch the accent"))
        sleep(1)
        shot("29-accent-in-practice")
    }

    func test5Settings() {
        signIn()
        see(button("Settings"))
        button("Settings").tap()
        see(text("Haptics"))
        sleep(1)
        shot("24-settings")
        // Saved, but the reload after it fails: both halves have to be said.
        button("United States").tap()
        see(button("Canada"))
        button("Canada").tap()
        see(text("That's saved"))
        sleep(1)
        shot("25-settings-saved")
    }
}
