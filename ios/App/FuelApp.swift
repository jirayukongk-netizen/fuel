import SwiftUI

@main
struct FuelApp: App {
    @StateObject private var fuel = Fuel()
    var body: some Scene {
        WindowGroup {
            WebScreen(model: fuel.web, name: "Fuel")
                .sheet(isPresented: $fuel.showSettings) { SettingsView(fuel: fuel) }
                .preferredColorScheme(.dark)
        }
    }
}

/// Today's totals as the page sends them.
struct Totals: Equatable {
    var day: String, kcal: Double, protein: Double, water: Double
    init?(_ d: [String: Any]) {
        guard let day = d["day"] as? String, day.count == 10 else { return nil }
        self.day = day
        kcal = d["kcal"] as? Double ?? 0; protein = d["protein"] as? Double ?? 0; water = d["water"] as? Double ?? 0
    }
}

@MainActor
final class Fuel: ObservableObject {
    let web = WebModel(home: URL(string: "https://fuel-nuttxjii.vercel.app/")!, tabs: ".tabbar")
    let health = HealthWriter()
    @Published var showSettings = false
    @Published var healthNote = ""
    private var last: (state: DayAttributes.ContentState, day: String, days: [Totals], partial: Bool)?
    private let store = UserDefaults.standard

    var healthOn: Bool { get { store.bool(forKey: "health") } set { objectWillChange.send(); store.set(newValue, forKey: "health") } }
    var liveOn: Bool { get { store.bool(forKey: "live") } set { objectWillChange.send(); store.set(newValue, forKey: "live") } }
    var gulpOn: Bool { get { store.bool(forKey: "gulp") } set { objectWillChange.send(); store.set(newValue, forKey: "gulp") } }

    init() {
        store.register(defaults: ["live": true])
        web.onMessage = { [weak self] in self?.receive($0) }
        web.onLoad = { [weak self] in
            guard let self, !self.store.bool(forKey: "welcomed") else { return }
            self.store.set(true, forKey: "welcomed")
            #if DEBUG
            if self.store.bool(forKey: "sample") { return }
            #endif
            self.showSettings = true
        }
        #if DEBUG
        if store.bool(forKey: "sample") { // launch with "-sample YES" to see the Live Activity without an app key
            let day = Self.dayKey(Date())
            Task { try? await Task.sleep(for: .seconds(1)); await DayLive.show(.init(kcal: 1240, kcalGoal: 1900, water: 1500, waterGoal: 2400, spent: 95, budget: 240), day: day) }
        }
        #endif
    }

    /// The app counts days in Bangkok time, like the server.
    static let zone = TimeZone(identifier: "Asia/Bangkok")!
    static func dayKey(_ d: Date) -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.calendar = Calendar(identifier: .gregorian); f.timeZone = zone; f.dateFormat = "yyyy-MM-dd"
        return f.string(from: d)
    }

    private func receive(_ m: [String: Any]) {
        switch m["type"] as? String {
        case "settings": showSettings = true
        case "today":
            guard let t = Totals(m) else { return }
            let g = m["goals"] as? [String: Any] ?? [:]
            let state = DayAttributes.ContentState(kcal: t.kcal, kcalGoal: g["kcal"] as? Double ?? 1900, water: t.water, waterGoal: g["water"] as? Double ?? 2400,
                                                   spent: m["spent"] as? Double ?? 0, budget: g["budget"] as? Double ?? 240)
            let past = (m["history"] as? [[String: Any]] ?? []).compactMap(Totals.init).filter { $0.day != t.day }
            last = (state, t.day, past + [t], m["partial"] as? Bool ?? false)
            apply()
        default: break
        }
    }

    func apply() {
        guard let last else { return }
        if liveOn, last.day == Self.dayKey(Date()) { Task { await DayLive.show(last.state, day: last.day) } } else { Task { await DayLive.end() } }
        if gulpOn { Gulp.plan(water: last.state.water, goal: last.state.waterGoal) }
        // When Notion didn't answer, the numbers may be too low, so Health waits for the next time.
        if healthOn, !last.partial { Task { healthNote = await health.write(last.days) } }
    }

    func setHealth(_ on: Bool) {
        guard on else { healthOn = false; healthNote = ""; return }
        Task {
            if let problem = await health.ask() { healthOn = false; healthNote = problem; return }
            healthOn = true
            healthNote = last == nil ? "On. Your food and water go to Health the next time Fuel loads." : "Writing…"
            apply()
        }
    }
    func setLive(_ on: Bool) { liveOn = on; if on { apply() } else { Task { await DayLive.end() } } }
    func setGulp(_ on: Bool) {
        guard on else { gulpOn = false; Gulp.clear(); return }
        Task { gulpOn = await Gulp.ask(); if gulpOn { apply() } }
    }
}

struct SettingsView: View {
    @ObservedObject var fuel: Fuel
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Toggle(isOn: Binding(get: { fuel.healthOn }, set: fuel.setHealth)) { Label("Save to Apple Health", systemImage: "heart.fill") }
                    if !fuel.healthNote.isEmpty { Text(fuel.healthNote).font(.footnote).foregroundStyle(.secondary) }
                } footer: { Text("Writes each day's calories, protein and water, starting with this month. Turn it on for one iPhone only, so days aren't counted twice.") }
                Section {
                    Toggle(isOn: Binding(get: { fuel.liveOn }, set: fuel.setLive)) { Label("Lock Screen and Dynamic Island", systemImage: "platter.filled.top.iphone") }
                } footer: { Text("Shows calories, water and money for today after you open Fuel. iPhone takes it away after about 8 hours. Opening Fuel brings it back.") }
                Section {
                    Toggle(isOn: Binding(get: { fuel.gulpOn }, set: fuel.setGulp)) { Label("Gulp reminders", systemImage: "drop.fill") }
                } footer: { Text("A nudge at 10:00, 13:00, 16:00 and 19:00, only when you're behind on water.") }
            }
            .navigationTitle("iPhone features")
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .presentationDetents([.large])
    }
}
