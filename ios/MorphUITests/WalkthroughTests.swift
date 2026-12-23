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
        see(app.tabBars.buttons["Journey"])
    }

    func test1SignIn() {
        app.launch()
        if app.tabBars.buttons["Journey"].waitForExistence(timeout: 4) { return } // still signed in from another run
        see(app.textFields.firstMatch)
        sleep(1)
        shot("01-sign-in")
        app.textFields.firstMatch.tap()
        app.textFields.firstMatch.typeText("someone@example.com")
        app.secureTextFields.firstMatch.tap()
        app.secureTextFields.firstMatch.typeText("wrong\n")
        see(text("don't match"))
        shot("02-sign-in-wrong")
    }

    func test2Tabs() {
        signIn()
        see(button("Continue"))
        sleep(1)
        shot("03-home")
        app.tabBars.buttons["Journey"].tap()
        see(button("Keep going"))
        sleep(1)
        shot("04-journey")
        button("Ser in the present").tap()
        see(text("Identity, origin"))
        sleep(1)
        shot("05-step")
        app.swipeUp()
        shot("06-step-forms")
        app.tabBars.buttons["Verbs"].tap()
        see(text("ser"))
        sleep(1)
        shot("07-verbs")
        app.tabBars.buttons["Review"].tap()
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
        app.tabBars.buttons["Verbs"].tap()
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
        sleep(1)
        shot("20-challenge")
        answer.typeText("zoy\n")
        see(text("Irregular form"))
        sleep(1)
        shot("21-challenge-wrong")
        answer.typeText("\n")
        sleep(1)
        answer.typeText("soy\n")
        usleep(400_000)
        shot("22-challenge-right")
        sleep(1)
        button("in a sentence").tap()
        see(button("Show me an example"))
        sleep(1)
        shot("23-sentence")
    }

    func test5Settings() {
        signIn()
        see(button("Settings"))
        button("Settings").tap()
        see(text("Haptics"))
        sleep(1)
        shot("24-settings")
    }
}
