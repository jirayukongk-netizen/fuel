import ActivityKit
import Foundation

/// Today's numbers, shown on the Lock Screen and in the Dynamic Island.
struct DayAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var kcal: Double, kcalGoal: Double
        var water: Double, waterGoal: Double
        var spent: Double, budget: Double
    }
    var day: String
    var started: Date
}
