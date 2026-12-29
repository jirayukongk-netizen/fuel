import ActivityKit
import SwiftUI
import WidgetKit

@main
struct FuelLiveBundle: WidgetBundle { var body: some Widget { DayWidget() } }

private let bite = Color(red: 0.98, green: 0.57, blue: 0.24), gulp = Color(red: 0.38, green: 0.65, blue: 0.98), mint = Color(red: 0.2, green: 0.83, blue: 0.6), over = Color(red: 0.97, green: 0.44, blue: 0.44)

private func n(_ v: Double) -> String { Int(v.rounded()).formatted(.number.locale(Locale(identifier: "en_US"))) }

private struct Ring: View {
    let value: Double, goal: Double, icon: String, color: Color
    var body: some View {
        ZStack {
            Circle().stroke(color.opacity(0.25), lineWidth: 3)
            Circle().trim(from: 0, to: goal > 0 ? min(1, value / goal) : 0).stroke(color, style: StrokeStyle(lineWidth: 3, lineCap: .round)).rotationEffect(.degrees(-90))
            Image(systemName: icon).font(.system(size: 9, weight: .bold)).foregroundStyle(color)
        }.frame(width: 22, height: 22)
    }
}

private struct Column: View {
    let icon: String, value: String, label: String, frac: Double, color: Color
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Label(value, systemImage: icon).font(.headline).monospacedDigit().foregroundStyle(color).lineLimit(1).minimumScaleFactor(0.7)
            ProgressView(value: min(1, max(0, frac))).tint(color)
            Text(label).font(.caption2).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct Three: View {
    let s: DayAttributes.ContentState
    var body: some View {
        HStack(spacing: 14) {
            Column(icon: "flame.fill", value: n(s.kcal), label: s.kcal > s.kcalGoal ? "\(n(s.kcal - s.kcalGoal)) kcal over" : "\(n(s.kcalGoal - s.kcal)) kcal left", frac: s.kcal / max(1, s.kcalGoal), color: s.kcal > s.kcalGoal ? over : bite)
            Column(icon: "drop.fill", value: n(s.water), label: s.water >= s.waterGoal ? "ml, goal reached" : "of \(n(s.waterGoal)) ml", frac: s.water / max(1, s.waterGoal), color: gulp)
            Column(icon: "bahtsign", value: n(s.spent), label: s.spent > s.budget ? "\(n(s.spent - s.budget)) baht over" : "\(n(s.budget - s.spent)) baht left", frac: s.spent / max(1, s.budget), color: s.spent > s.budget ? over : mint)
        }
    }
}

struct DayWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DayAttributes.self) { c in
            VStack(alignment: .leading, spacing: 10) {
                Text(c.isStale ? "Fuel · open to start a new day" : "Fuel · today").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                Three(s: c.state)
            }
            .padding(16)
            .activityBackgroundTint(Color(red: 0.043, green: 0.043, blue: 0.10).opacity(0.9))
            .activitySystemActionForegroundColor(.white)
            .environment(\.colorScheme, .dark)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) { Three(s: c.state).padding(.top, 6) }
            } compactLeading: {
                Ring(value: c.state.kcal, goal: c.state.kcalGoal, icon: "flame.fill", color: c.state.kcal > c.state.kcalGoal ? over : bite)
            } compactTrailing: {
                Ring(value: c.state.water, goal: c.state.waterGoal, icon: "drop.fill", color: gulp)
            } minimal: {
                Ring(value: c.state.kcal, goal: c.state.kcalGoal, icon: "flame.fill", color: c.state.kcal > c.state.kcalGoal ? over : bite)
            }
        }
    }
}
