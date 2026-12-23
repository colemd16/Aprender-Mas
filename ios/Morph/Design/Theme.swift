import SwiftUI

extension Color {
    private static func pair(_ light: UInt32, _ dark: UInt32) -> Color {
        func ui(_ hex: UInt32) -> UIColor {
            UIColor(red: CGFloat(hex >> 16 & 0xff) / 255, green: CGFloat(hex >> 8 & 0xff) / 255, blue: CGFloat(hex & 0xff) / 255, alpha: 1)
        }
        return Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? ui(dark) : ui(light) })
    }

    static let ground = pair(0xf2f3f6, 0x0a0c14)
    static let ink = pair(0x0d0f14, 0xf4f5fb)
    static let inkSoft = pair(0x2c3140, 0xcfd3e2)
    static let inkMuted = pair(0x555b6b, 0x959bb0)
    static let panel = pair(0xffffff, 0x171a27)
    // Ultramarine, as a fill under white text and as text itself.
    static let accentFill = pair(0x3346ff, 0x4a5bff)
    static let accentText = pair(0x1f2bd6, 0x9aa5ff)
    static let tangerine = pair(0xff6b3d, 0xff7a50)
    static let onTangerine = pair(0x1c0c05, 0x1c0c05)
    static let right = pair(0x087a51, 0x3fd6a0)
    static let wrong = pair(0xd92d3a, 0xff7480)
    static let note = pair(0xc2410c, 0xffa06b)
}

extension Verdict {
    var color: Color { self == .correct ? .right : self == .acceptable ? .note : .wrong }
}

extension Font {
    // Words in the language being learned are round and heavy; everything said about them is plain.
    static func word(_ size: CGFloat, _ weight: Font.Weight = .heavy) -> Font { .system(size: size, weight: weight, design: .rounded) }
    static func word(_ style: Font.TextStyle, _ weight: Font.Weight = .heavy) -> Font { .system(style, design: .rounded, weight: weight) }
    static let eyebrow = Font.system(.caption, design: .rounded, weight: .bold)
    static let count = Font.system(.footnote, design: .rounded, weight: .semibold).monospacedDigit()
}

// MARK: The ground everything sits on

// Colors that drift slowly behind the page. While an answer is being checked they gather
// in the middle, and they flush with the verdict.
struct Backdrop: View {
    enum Mood: Equatable { case calm, thinking, verdict(Verdict) }
    var mood = Mood.calm
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.colorScheme) private var scheme
    @Environment(\.scenePhase) private var scene

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 20, paused: still || scene != .active)) { context in
            let t = still ? 0 : context.date.timeIntervalSinceReferenceDate
            MeshGradient(width: 3, height: 3, points: points(t), colors: colors)
        }
        .opacity(scheme == .dark ? 0.55 : 0.9)
        .background(Color.ground)
        .overlay {
            RadialGradient(colors: [glow.opacity(scheme == .dark ? 0.34 : 0.22), .clear], center: .init(x: 0.5, y: 0.3), startRadius: 10, endRadius: 460)
                .opacity(mood == .calm ? 0 : 1)
        }
        .animation(.smooth(duration: 0.7), value: mood)
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }

    private var glow: Color {
        switch mood {
        case .calm: .clear
        case .thinking: .accentFill
        case .verdict(let v): v.color
        }
    }

    private func points(_ t: Double) -> [SIMD2<Float>] {
        func wave(_ speed: Double, _ phase: Double, _ size: Double) -> Float { Float(sin(t * speed + phase) * size) }
        return [
            [0, 0], [0.5 + wave(0.13, 0, 0.16), 0], [1, 0],
            [0, 0.45 + wave(0.11, 1, 0.12)], [0.5 + wave(0.17, 2, 0.2), 0.5 + wave(0.12, 3, 0.18)], [1, 0.55 + wave(0.1, 4, 0.12)],
            [0, 1], [0.5 + wave(0.09, 5, 0.18), 1], [1, 1],
        ]
    }

    private var colors: [Color] {
        let periwinkle = Color(red: 0.60, green: 0.65, blue: 1), mint = Color(red: 0.56, green: 0.89, blue: 0.78), peach = Color(red: 1, green: 0.72, blue: 0.6)
        return [
            .ground, .ground, periwinkle.mix(with: .ground, by: 0.45),
            mint.mix(with: .ground, by: 0.72), .ground, .ground,
            mint.mix(with: .ground, by: 0.6), .ground, peach.mix(with: .ground, by: 0.6),
        ]
    }
}

// MARK: The mark

// A lowercase m whose last leg drips into a drop: a shape mid-change.
struct MarkLetter: Shape {
    func path(in rect: CGRect) -> Path {
        let k = min(rect.width, rect.height) / 1024
        var p = Path()
        p.move(to: CGPoint(x: 290, y: 690))
        p.addLine(to: CGPoint(x: 290, y: 430))
        p.addArc(center: CGPoint(x: 401, y: 430), radius: 111, startAngle: .degrees(180), endAngle: .degrees(0), clockwise: false)
        p.addLine(to: CGPoint(x: 512, y: 690))
        p.move(to: CGPoint(x: 512, y: 430))
        p.addArc(center: CGPoint(x: 623, y: 430), radius: 111, startAngle: .degrees(180), endAngle: .degrees(0), clockwise: false)
        p.addLine(to: CGPoint(x: 734, y: 570))
        return p.strokedPath(StrokeStyle(lineWidth: 118, lineCap: .round, lineJoin: .round))
            .applying(CGAffineTransform(scaleX: k, y: k))
    }
}

struct MarkDrop: Shape {
    func path(in rect: CGRect) -> Path {
        let k = min(rect.width, rect.height) / 1024
        var p = Path()
        p.move(to: CGPoint(x: 734, y: 666))
        p.addCurve(to: CGPoint(x: 794, y: 766), control1: CGPoint(x: 756, y: 702), control2: CGPoint(x: 794, y: 730))
        p.addArc(center: CGPoint(x: 734, y: 766), radius: 60, startAngle: .degrees(0), endAngle: .degrees(180), clockwise: false)
        p.addCurve(to: CGPoint(x: 734, y: 666), control1: CGPoint(x: 674, y: 730), control2: CGPoint(x: 712, y: 702))
        p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: k, y: k))
    }
}

struct Mark: View {
    var size: CGFloat = 72
    var drip: CGFloat = 0

    var body: some View {
        ZStack {
            MarkLetter().fill(.white)
            MarkDrop().fill(Color(red: 1, green: 0.54, blue: 0.36)).offset(y: drip * size * 0.09)
        }
        .frame(width: size, height: size)
        .background(
            LinearGradient(colors: [Color(red: 0.36, green: 0.42, blue: 1), Color(red: 0.2, green: 0.27, blue: 1), Color(red: 0.13, green: 0.19, blue: 0.83)], startPoint: .topLeading, endPoint: .bottomTrailing),
            in: .rect(cornerRadius: size * 0.235, style: .continuous)
        )
        .shadow(color: .accentFill.opacity(0.35), radius: size * 0.2, y: size * 0.1)
        .accessibilityHidden(true)
    }
}

// Waiting: the mark drips.
struct Dripping: View {
    var size: CGFloat = 72
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        Group {
            if still { Mark(size: size) }
            else {
                PhaseAnimator([0.0, 1.0]) { drip in Mark(size: size, drip: drip) } animation: { _ in .spring(duration: 0.7, bounce: 0.5) }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement()
        .accessibilityLabel(tr("Loading", "Cargando"))
    }
}
