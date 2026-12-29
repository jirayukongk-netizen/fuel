import Foundation
import HealthKit

/// Keeps one Health sample per day for calories, protein and water, equal to that day's totals in Fuel.
actor HealthWriter {
    private let store = HKHealthStore()
    private let kinds: [(HKQuantityTypeIdentifier, HKUnit, KeyPath<Totals, Double>)] = [
        (.dietaryEnergyConsumed, .kilocalorie(), \.kcal),
        (.dietaryProtein, .gram(), \.protein),
        (.dietaryWater, .literUnit(with: .milli), \.water)
    ]
    private var types: Set<HKSampleType> { Set(kinds.map { HKQuantityType($0.0) }) }

    /// Asks for access. Returns what went wrong, or nil.
    func ask() async -> String? {
        guard HKHealthStore.isHealthDataAvailable() else { return "This device has no Apple Health." }
        do { try await store.requestAuthorization(toShare: types, read: []) }
        catch { return "Health isn't allowed in this install (\(error.localizedDescription)) Installing Fuel from Xcode fixes this. SideStore leaves Health out." }
        return types.contains { store.authorizationStatus(for: $0) == .sharingAuthorized } ? nil : "Health access is off. Turn it on in Settings > Apps > Health > Data Access & Devices > Fuel."
    }

    private static var calendar: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = Fuel.zone; return c }
    private static func start(of day: String) -> Date? {
        let p = day.split(separator: "-").compactMap { Int($0) }
        return p.count == 3 ? calendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil
    }

    func write(_ days: [Totals]) async -> String {
        var done = UserDefaults.standard.dictionary(forKey: "healthWritten") as? [String: Double] ?? [:]
        var problem: String?
        for t in days {
            guard let start = Self.start(of: t.day), let end = Self.calendar.date(byAdding: .day, value: 1, to: start), start <= Date() else { continue }
            for (id, unit, path) in kinds {
                let value = t[keyPath: path], key = t.day + id.rawValue
                if done[key] == value || (done[key] == nil && value <= 0) { continue }
                let type = HKQuantityType(id)
                guard store.authorizationStatus(for: type) == .sharingAuthorized else { continue }
                do {
                    // Only samples that Fuel itself wrote can be deleted here.
                    _ = try? await store.deleteObjects(of: type, predicate: HKQuery.predicateForSamples(withStart: start, end: end))
                    if value > 0 {
                        let at = min(start.addingTimeInterval(12 * 3600), Date())
                        try await store.save(HKQuantitySample(type: type, quantity: HKQuantity(unit: unit, doubleValue: value), start: at, end: at, metadata: [
                            HKMetadataKeySyncIdentifier: "fuel-" + key, HKMetadataKeySyncVersion: Int(Date().timeIntervalSince1970)]))
                    }
                    done[key] = value
                } catch { problem = error.localizedDescription }
            }
        }
        UserDefaults.standard.set(done, forKey: "healthWritten")
        if let problem { return "Some days didn't reach Health: \(problem)" }
        return "Health is up to date, \(Date().formatted(date: .omitted, time: .shortened))."
    }
}
