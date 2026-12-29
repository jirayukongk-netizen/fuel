import ActivityKit
import Foundation
import UserNotifications

@MainActor
enum DayLive {
    static func show(_ state: DayAttributes.ContentState, day: String) async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        var c = Calendar(identifier: .gregorian); c.timeZone = Fuel.zone
        let content = ActivityContent(state: state, staleDate: c.nextDate(after: Date(), matching: DateComponents(hour: 0, minute: 0), matchingPolicy: .nextTime))
        var current: Activity<DayAttributes>?
        for a in Activity<DayAttributes>.activities {
            // iPhone stops one after 8 hours, so an older one is replaced while Fuel is open.
            let usable = a.activityState == .active || a.activityState == .stale
            if current == nil, usable, a.attributes.day == day, a.attributes.started > Date().addingTimeInterval(-4 * 3600) { current = a } else { await a.end(nil, dismissalPolicy: .immediate) }
        }
        if let current { if current.content.state != state { await current.update(content) } }
        else { _ = try? Activity.request(attributes: DayAttributes(day: day, started: Date()), content: content) }
    }
    static func end() async { for a in Activity<DayAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
}

/// Water nudges, planned on the phone for today and tomorrow each time Fuel gets new numbers.
@MainActor
enum Gulp {
    private static let hours = [10, 13, 16, 19]
    private static var ids: [String] { [0, 1].flatMap { d in hours.map { "gulp-\(d)-\($0)" } } }
    static func ask() async -> Bool { (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false }
    static func clear() { UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids) }
    static func plan(water: Double, goal: Double) {
        clear()
        var c = Calendar(identifier: .gregorian); c.timeZone = Fuel.zone
        for d in [0, 1] {
            guard let day = c.date(byAdding: .day, value: d, to: Date()) else { continue }
            for h in hours {
                guard let at = c.date(bySettingHour: h, minute: 0, second: 0, of: day), at > Date() else { continue }
                let due = goal * Double(h - 7) / 15 // on pace for the goal by 22:00
                if d == 0, water >= due { continue }
                let n = UNMutableNotificationContent()
                n.title = "💧 Time for a gulp"
                n.body = d == 0 ? "You're at \(Int(water)) of \(Int(goal)) ml. About \(Int(due)) ml by now keeps you on pace." : "Have some water and log it in Fuel."
                n.sound = .default
                let when = c.dateComponents([.calendar, .timeZone, .year, .month, .day, .hour, .minute], from: at)
                UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "gulp-\(d)-\(h)", content: n, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
            }
        }
    }
}
