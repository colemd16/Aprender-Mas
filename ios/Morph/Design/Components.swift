import SwiftUI

// MARK: Buttons

// Buttons give under the finger: a click going down, a lighter one coming up.
struct PressStyle: ButtonStyle {
    enum Look { case primary, tangerine, dark, quiet, plain }
    enum Feel { case press, tap, none } // `tap` is felt on release only, for things you might be scrolling past
    var look = Look.plain
    var feel = Feel.press
    var wide = false
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        label(configuration)
            .scaleEffect(configuration.isPressed ? (look == .plain ? 0.97 : 0.95) : 1)
            .opacity(enabled ? 1 : 0.4)
            .animation(.spring(duration: 0.28, bounce: 0.45), value: configuration.isPressed)
            .onChange(of: configuration.isPressed) { _, down in
                guard feel == .press else { return }
                Haptics.shared.play(down ? HapticScore.press : HapticScore.release)
            }
    }

    @ViewBuilder private func label(_ configuration: Configuration) -> some View {
        if look == .plain {
            configuration.label.contentShape(.rect)
        } else {
            configuration.label
                .font(.system(.body, design: .rounded, weight: .bold))
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .padding(.horizontal, 22)
                .frame(maxWidth: wide ? .infinity : nil, minHeight: 52)
                .foregroundStyle(look == .tangerine ? Color.onTangerine : look == .quiet ? .ink : look == .dark ? .ground : .white)
                .background {
                    switch look {
                    case .primary: Capsule().fill(Color.accentFill.gradient).shadow(color: .accentFill.opacity(0.35), radius: 14, y: 8)
                    case .tangerine: Capsule().fill(Color.tangerine.gradient)
                    case .dark: Capsule().fill(Color.ink)
                    default: Capsule().fill(Color.ink.opacity(0.07))
                    }
                }
                .contentShape(.capsule)
        }
    }
}

extension ButtonStyle where Self == PressStyle {
    static func press(_ look: PressStyle.Look, wide: Bool = false) -> PressStyle { PressStyle(look: look, wide: wide) }
    static var card: PressStyle { PressStyle(feel: .none) }
    static var soft: PressStyle { PressStyle() }
}

struct RoundButton: View {
    let symbol: String
    let label: String
    var active = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: symbol)
                .font(.system(size: 17, weight: .bold))
                .contentTransition(.symbolEffect(.replace))
                .foregroundStyle(active ? .white : Color.ink)
                .frame(width: 44, height: 44)
                .glass(in: .circle, tint: active ? .accentFill : nil)
        }
        .buttonStyle(.soft)
        .accessibilityLabel(label)
    }
}

// MARK: Surfaces

extension View {
    // Liquid Glass where the phone has it, frosted material where it doesn't.
    @ViewBuilder func glass(in shape: some Shape, tint: Color? = nil) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26, *) {
            glassEffect(.regular.tint(tint).interactive(), in: shape)
        } else {
            frosted(in: shape, tint: tint)
        }
        #else
        frosted(in: shape, tint: tint)
        #endif
    }

    private func frosted(in shape: some Shape, tint: Color?) -> some View {
        background {
            shape.fill(.ultraThinMaterial)
            if let tint { shape.fill(tint) } else { shape.stroke(.white.opacity(0.25), lineWidth: 0.5) }
        }
        .shadow(color: .black.opacity(0.08), radius: 12, y: 6)
    }

    func panel(_ radius: CGFloat = 24, padding: CGFloat = 18) -> some View {
        self.padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.panel.opacity(0.78), in: .rect(cornerRadius: radius, style: .continuous))
            .overlay { RoundedRectangle(cornerRadius: radius, style: .continuous).strokeBorder(Color.ink.opacity(0.06), lineWidth: 1) }
    }

    // Arriving: things rise into place, one after another.
    func arrives(_ order: Int = 0, after delay: Double = 0) -> some View { modifier(Arrive(delay: delay + Double(order) * 0.07)) }

    // What floats over a scrolling page at one edge: the page blurs away underneath it.
    func afloat(_ edge: VerticalEdge = .bottom) -> some View {
        background {
            Rectangle().fill(.ultraThinMaterial)
                .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.2)], startPoint: edge == .bottom ? .top : .bottom, endPoint: edge == .bottom ? .bottom : .top))
                .ignoresSafeArea()
        }
    }

    func page() -> some View {
        scrollContentBackground(.hidden)
            .background { Backdrop() }
            .toolbarBackground(.hidden, for: .navigationBar)
    }

    func shake(_ times: Int) -> some View {
        keyframeAnimator(initialValue: 0.0, trigger: times) { view, x in view.offset(x: x) } keyframes: { _ in
            KeyframeTrack {
                LinearKeyframe(-9, duration: 0.06)
                LinearKeyframe(8, duration: 0.08)
                LinearKeyframe(-5, duration: 0.08)
                SpringKeyframe(0, duration: 0.2)
                CubicKeyframe(0, duration: 0.1) // the spring is cut short of home, and would stay there
            }
        }
    }
}

private struct Arrive: ViewModifier {
    let delay: Double
    @State private var here = false
    @Environment(\.accessibilityReduceMotion) private var still

    func body(content: Content) -> some View {
        content
            .opacity(here ? 1 : 0)
            .offset(y: here || still ? 0 : 18)
            .onAppear { withAnimation(.spring(duration: 0.55, bounce: 0.25).delay(delay)) { here = true } }
    }
}

struct Pill<Content: View>: View {
    var color = Color.ink
    @ViewBuilder var content: Content
    var body: some View {
        content
            .font(.system(.subheadline, design: .rounded, weight: .semibold))
            .foregroundStyle(color == .ink ? .inkSoft : color)
            .padding(.horizontal, 13)
            .padding(.vertical, 7)
            .background(color.opacity(color == .ink ? 0.07 : 0.13), in: .capsule)
    }
}

struct Eyebrow: View {
    let text: String
    init(_ text: String) { self.text = text }
    var body: some View { Text(text).font(.eyebrow).tracking(0.8).textCase(.uppercase) }
}

struct Heading: View {
    let text: String
    init(_ text: String) { self.text = text }
    var body: some View {
        Text(text).font(.system(.title3, design: .rounded, weight: .bold)).foregroundStyle(Color.ink).accessibilityAddTraits(.isHeader)
    }
}

// MARK: Progress

struct Ring: View {
    var value: Double
    var size: CGFloat = 44
    var line: CGFloat = 5
    var color = Color.accentFill
    var track: Color?

    var body: some View {
        ZStack {
            Circle().stroke(track ?? color.opacity(0.16), lineWidth: line)
            Circle()
                .trim(from: 0, to: min(1, max(0, value)))
                .stroke(color, style: StrokeStyle(lineWidth: line, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .frame(width: size, height: size)
        .animation(.spring(duration: 0.6), value: value)
        .accessibilityElement()
        .accessibilityLabel(tr("Progress", "Avance"))
        .accessibilityValue(Text(value, format: .percent.precision(.fractionLength(0))))
    }
}

// A ring that fills when it appears, and is felt filling.
struct FillingRing<Center: View>: View {
    let value: Double
    var size: CGFloat = 170
    var line: CGFloat = 16
    var color = Color.accentFill
    var delay = 0.25
    @ViewBuilder var center: Center
    @State private var shown = 0.0
    private let duration = 0.9

    var body: some View {
        ZStack {
            Circle().stroke(color.opacity(0.15), lineWidth: line)
            Circle().trim(from: 0, to: shown)
                .stroke(color.gradient, style: StrokeStyle(lineWidth: line, lineCap: .round))
                .rotationEffect(.degrees(-90))
            center
        }
        .frame(width: size, height: size)
        .task {
            Haptics.shared.warmUp()
            try? await Task.sleep(for: .seconds(delay))
            guard !Task.isCancelled else { return }
            Haptics.shared.play(HapticScore.fill(to: value, over: duration))
            withAnimation(.easeOut(duration: duration)) { shown = value }
        }
    }
}

struct Bar: View {
    var value: Double
    var color = Color.accentFill
    var height: CGFloat = 8
    var body: some View {
        GeometryReader { geo in
            Capsule().fill(color.opacity(0.16)).overlay(alignment: .leading) {
                Capsule().fill(color.gradient).frame(width: value <= 0 ? 0 : max(height, geo.size.width * min(1, value)))
            }
        }
        .frame(height: height)
        .animation(.spring(duration: 0.6, bounce: 0.3), value: value)
        .accessibilityElement()
        .accessibilityLabel(tr("Progress", "Avance"))
        .accessibilityValue(Text(value, format: .percent.precision(.fractionLength(0))))
    }
}

// MARK: Text

struct Explain: View {
    let text: String
    var font = Font.body
    init(_ text: String, font: Font = .body) { self.text = text; self.font = font }

    var body: some View {
        RichText.parse(text).reduce(Text(verbatim: "")) { sum, run in
            switch run.style {
            case .plain: sum + Text(verbatim: run.text)
            case .bold: sum + Text(verbatim: run.text).bold().foregroundStyle(Color.ink)
            case .target: sum + Text(verbatim: run.text).fontDesign(.rounded).fontWeight(.semibold).foregroundStyle(Color.accentText)
            }
        }
        .font(font)
        .foregroundStyle(Color.inkSoft)
        .lineSpacing(3)
        .fixedSize(horizontal: false, vertical: true)
    }
}

struct Markdown: View {
    let text: String
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Array(RichText.blocks(text).enumerated()), id: \.offset) { _, block in
                switch block {
                case .paragraph(let text): Explain(text)
                case .bullets(let items):
                    VStack(alignment: .leading, spacing: 9) {
                        ForEach(items, id: \.self) { item in
                            HStack(alignment: .firstTextBaseline, spacing: 10) {
                                Circle().fill(Color.tangerine).frame(width: 6, height: 6).alignmentGuide(.firstTextBaseline) { $0[.bottom] + 3 }
                                Explain(item)
                            }
                        }
                    }
                case .table(let header, let rows):
                    ScrollView(.horizontal, showsIndicators: false) {
                        Grid(alignment: .leading, horizontalSpacing: 20, verticalSpacing: 10) {
                            GridRow { ForEach(Array(header.enumerated()), id: \.offset) { Text($1).font(.eyebrow).foregroundStyle(Color.inkMuted) } }
                            ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                                Divider()
                                GridRow {
                                    ForEach(Array(row.enumerated()), id: \.offset) { i, cell in
                                        if i == 0 { Text(cell).font(.word(.body, .bold)).foregroundStyle(Color.ink) } else { Explain(cell, font: .subheadline) }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

// MARK: Layout

// Pills and chips, wrapped like words.
struct Flow: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(subviews, width: proposal.width ?? .infinity).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (view, spot) in zip(subviews, arrange(subviews, width: bounds.width).spots) {
            view.place(at: CGPoint(x: bounds.minX + spot.minX, y: bounds.minY + spot.minY), proposal: ProposedViewSize(spot.size))
        }
    }

    private func arrange(_ subviews: Subviews, width: CGFloat) -> (size: CGSize, spots: [CGRect]) {
        var spots: [CGRect] = [], x: CGFloat = 0, y: CGFloat = 0, line: CGFloat = 0, widest: CGFloat = 0
        for view in subviews {
            var size = view.sizeThatFits(.unspecified)
            size.width = min(size.width, width)
            if x > 0, x + size.width > width { x = 0; y += line + spacing; line = 0 }
            spots.append(CGRect(origin: CGPoint(x: x, y: y), size: size))
            x += size.width + spacing
            line = max(line, size.height)
            widest = max(widest, x - spacing)
        }
        return (CGSize(width: widest, height: y + line), spots)
    }
}

// MARK: When there's nothing to show

struct Trouble: View {
    let message: String
    let retry: () async -> Void
    @State private var trying = false

    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: "cloud.bolt").font(.system(size: 40, weight: .semibold)).foregroundStyle(Color.inkMuted)
            Text(message).multilineTextAlignment(.center).foregroundStyle(Color.inkSoft)
            Button(tr("Try again", "Intentar de nuevo")) {
                trying = true
                Task { await retry(); trying = false }
            }
            .buttonStyle(.press(.primary))
            .disabled(trying)
        }
        .frame(maxWidth: 360)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .onAppear { Haptics.shared.play(HapticScore.failed) }
    }
}

struct Complaint: View {
    let text: String
    init(_ text: String) { self.text = text }
    var body: some View {
        Label(text, systemImage: "exclamationmark.circle.fill")
            .font(.subheadline.weight(.medium))
            .foregroundStyle(Color.wrong)
            .frame(maxWidth: .infinity, alignment: .leading)
            .transition(.opacity.combined(with: .move(edge: .top)))
    }
}

// Shows a page's data as it comes: waiting, broken, or here. Keeps showing what it has
// while it fetches it again.
struct Loading<T, Content: View>: View {
    let page: Loaded<T>
    let retry: () async -> Void
    @ViewBuilder let content: (T) -> Content

    var body: some View {
        if let value = page.value { content(value) }
        else if let error = page.error { Trouble(message: error, retry: retry).padding(24) }
        else { Dripping() }
    }
}

extension AppModel {
    // Fetches a page into its slot.
    func load<T: Decodable>(_ slot: ReferenceWritableKeyPath<AppModel, Loaded<T>>, _ path: String) async {
        do {
            let value: T = try await API.shared.get(path)
            withAnimation(.smooth) { self[keyPath: slot] = Loaded(value: value) }
        } catch where error.isCancellation {
        } catch {
            handle(error)
            self[keyPath: slot].error = error.text
        }
    }
}
