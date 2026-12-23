import PhotosUI
import SwiftUI

struct SettingsScreen: View {
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @State private var photo: PhotosPickerItem?
    @State private var strength = Haptics.shared.strength
    @State private var problem: String?
    @State private var busy = false
    @State private var newNative: Lang?
    @State private var leaving = false
    @State private var picking = false

    var body: some View {
        NavigationStack {
            Form {
                if let problem { Complaint(problem).listRowBackground(Color.clear) }
                profile
                feel
                learning
                Section(tr("Account", "Cuenta")) {
                    if let email = app.me?.email { LabeledContent(tr("Signed in as", "Sesión iniciada como"), value: email) }
                    Button(tr("Sign out", "Cerrar sesión"), role: .destructive) { leaving = true }
                }
            }
            .scrollContentBackground(.hidden)
            .background { Backdrop() }
            .disabled(busy)
            .navigationTitle(tr("Settings", "Ajustes"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(tr("Done", "Listo")) { dismiss() }.fontWeight(.bold) } }
            .navigationDestination(isPresented: $picking) {
                CountryList(all: app.me?.countries ?? [], suggested: app.me?.suggestedCountries[(app.me?.nativeLanguage ?? .en).rawValue] ?? [], picked: app.me?.country) { code in
                    picking = false
                    save(.init(change: "country", code: code))
                }
                .background { Backdrop() }
                .navigationTitle(tr("Where are you from?", "¿De dónde eres?"))
                .navigationBarTitleDisplayMode(.inline)
            }
        }
        .onChange(of: picking) { _, open in Haptics.shared.play(open ? HapticScore.push : HapticScore.pop) }
        .onChange(of: photo) { _, item in if let item { upload(item) } }
        .confirmationDialog(tr("Sign out of Morph?", "¿Cerrar sesión en Morph?"), isPresented: $leaving, titleVisibility: .visible) {
            Button(tr("Sign out", "Cerrar sesión"), role: .destructive) { dismiss(); Task { await app.signOut() } }
        }
        .alert(tr("Change the language you speak", "Cambiar el idioma que hablas"), isPresented: Binding(get: { newNative != nil }, set: { if !$0 { newNative = nil } }), presenting: newNative) { lang in
            Button(tr("I speak \(lang.inText)", "Hablo \(lang.inText)")) { save(.init(change: "native", code: lang.rawValue)) }
            Button(tr("Cancel", "Cancelar"), role: .cancel) {}
        } message: { lang in
            if app.me?.languages.contains(lang) == true {
                Text(tr("You're learning \(lang.inText). If you speak it, it comes off your list. Your progress stays saved, and it's back if you change this again.", "Estás aprendiendo \(lang.inText). Si lo hablas, sale de tu lista. Tu avance queda guardado y vuelve si cambias esto otra vez."))
            } else {
                Text(tr("Morph will explain everything in \(lang.inText).", "Morph te explicará todo en \(lang.inText)."))
            }
        }
    }

    private var profile: some View {
        Section(tr("About you", "Sobre ti")) {
            HStack(spacing: 16) {
                Avatar(size: 72)
                VStack(alignment: .leading, spacing: 10) {
                    PhotosPicker(app.me?.avatarUrl == nil ? tr("Add a photo", "Agregar una foto") : tr("Change photo", "Cambiar foto"), selection: $photo, matching: .images)
                    if app.me?.avatarUrl != nil {
                        Button(tr("Remove", "Quitar"), role: .destructive) { attempt { try await API.shared.delete("/api/v1/me/avatar"); try await app.reloadSaved() } }
                    }
                }
                .buttonStyle(.borderless)
                if busy { Spacer(); ProgressView() }
            }
            Button { picking = true } label: {
                LabeledContent(tr("From", "De")) { Text(app.me?.country.map { "\(Country.flag($0)) \(Country.name($0))" } ?? tr("Add your country", "Agrega tu país")) }
            }
            .foregroundStyle(Color.ink)
            Picker(tr("I speak", "Hablo"), selection: Binding(get: { app.me?.nativeLanguage ?? .en }, set: { if $0 != app.me?.nativeLanguage { newNative = $0 } })) {
                ForEach(Lang.allCases, id: \.self) { Text($0.name).tag($0) }
            }
        }
    }

    // A strip to feel the strengths on.
    private var feel: some View {
        Section {
            Picker(tr("Haptics", "Vibración"), selection: $strength) {
                Text(tr("Off", "No")).tag(Haptics.Strength.off)
                Text(tr("Subtle", "Suave")).tag(Haptics.Strength.subtle)
                Text(tr("Full", "Completa")).tag(Haptics.Strength.full)
            }
            .pickerStyle(.segmented)
            .onChange(of: strength) { _, new in
                Haptics.shared.strength = new
                Haptics.shared.play(HapticScore.run(5))
            }
            WordToy(words: app.course?.voice.ticker.flatMap { [$0.verb, $0.form] } ?? [], size: 34)
        } header: { Text(tr("Haptics", "Vibración")) } footer: { Text(tr("Tap the word to feel it change.", "Toca la palabra para sentir cómo cambia.")) }
    }

    private var learning: some View {
        Section(tr("Learning", "Aprendiendo")) {
            ForEach(app.me?.courses.filter { $0.from == app.me?.nativeLanguage } ?? [], id: \.id) { course in
                let started = app.me?.languages.contains(course.to) == true
                let active = app.me?.activeLanguage == course.to
                Button {
                    guard !active, course.available else { return }
                    save(.init(change: started ? "switch" : "add", code: course.to.rawValue))
                } label: {
                    HStack {
                        Text(course.to.name).foregroundStyle(Color.ink)
                        Spacer()
                        Text(active ? tr("Practicing", "Practicando") : !course.available ? tr("Coming soon", "Muy pronto") : started ? tr("Switch", "Cambiar") : tr("Add", "Agregar"))
                            .foregroundStyle(active || !course.available ? Color.inkMuted : .accentText)
                    }
                }
            }
        }
    }

    private func save(_ change: AppModel.Change) { attempt { try await app.change(change) } }

    private func attempt(_ work: @escaping () async throws -> Void) {
        busy = true
        problem = nil
        Task {
            defer { busy = false }
            do { try await work(); Haptics.shared.play(HapticScore.on) }
            catch { withAnimation { problem = error.text }; Haptics.shared.play(HapticScore.failed) }
        }
    }

    private func upload(_ item: PhotosPickerItem) {
        attempt {
            defer { photo = nil }
            guard let data = try await item.loadTransferable(type: Data.self), let jpeg = UIImage(data: data)?.square(512)?.jpegData(compressionQuality: 0.85) else {
                throw APIError.message(tr("That photo couldn't be read. Try another one.", "No se pudo leer esa foto. Prueba con otra."))
            }
            try await API.shared.upload(jpeg: jpeg, to: "/api/v1/me/avatar")
            try await app.reloadSaved()
        }
    }
}

private extension UIImage {
    // The middle of the picture, redrawn, which leaves its metadata (like where it was taken) behind.
    func square(_ side: CGFloat) -> UIImage? {
        guard size.width > 0, size.height > 0 else { return nil }
        let scale = side / min(size.width, size.height)
        let drawn = CGSize(width: size.width * scale, height: size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
            draw(in: CGRect(x: (side - drawn.width) / 2, y: (side - drawn.height) / 2, width: drawn.width, height: drawn.height))
        }
    }
}
