import SwiftUI

/// The page's own tab bar as iOS Liquid Glass. The page says where its bar is and which tabs it has;
/// its bar is invisible in this app and this one sits exactly on top of it.
struct TabState: Equatable {
    struct Item: Equatable { var id: String, icon: String, label: String }
    var frame = CGRect.zero, items: [Item] = [], on = 0, visible = false, light = false

    init() {}
    init?(_ m: [String: Any]) {
        guard let r = m["rect"] as? [Double], r.count == 4, let list = m["items"] as? [[String: Any]], !list.isEmpty else { return nil }
        frame = CGRect(x: r[0], y: r[1], width: r[2], height: r[3])
        items = list.map {
            let text = ($0["text"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            return Item(id: $0["id"] as? String ?? "", icon: String(text.prefix(1)), label: text.dropFirst().trimmingCharacters(in: .whitespacesAndNewlines))
        }
        on = min(max(0, m["on"] as? Int ?? 0), list.count - 1)
        visible = m["visible"] as? Bool ?? false
        light = m["light"] as? Bool ?? false
    }

    /// Runs in the page: hides its bar and reports the bar whenever something about it changes.
    static func script(selector: String) -> String {
        """
        (function () {
          if (!window.NativeApp) return;
          var sel = "\(selector)", last = "", st = document.createElement("style");
          st.textContent = sel + "{opacity:0!important}";
          document.head.appendChild(st);
          function look() {
            var n = document.querySelector(sel); if (!n || document.hidden) return;
            var r = n.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), a = document.activeElement;
            var typing = !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "file" && a.type !== "checkbox" && a.type !== "range";
            var list = [].slice.call(n.querySelectorAll("[data-tab]"));
            var m = { type: "tabs", rect: [r.left, r.top, r.width, r.height], visible: r.width > 0 && !!e && n.contains(e) && !typing,
              light: document.body.classList.contains("lighttab") || document.body.classList.contains("dawn"),
              items: list.map(function (b) { return { id: b.getAttribute("data-tab"), text: b.textContent }; }),
              on: list.findIndex(function (b) { return b.classList.contains("on") || b.getAttribute("aria-selected") === "true"; }) };
            var s = JSON.stringify(m); if (s !== last) { last = s; window.NativeApp.post(m); }
          }
          setInterval(look, 120); look();
          window.__nativeTab = function (id) { var b = document.querySelector(sel + ' [data-tab="' + id + '"]'); if (b) b.click(); look(); };
        })();
        """
    }
}

struct GlassTabs: View {
    @ObservedObject var model: WebModel
    @State private var finger: CGFloat?   // where the pill is while a finger holds it
    @State private var under = 0          // the tab under the finger
    @State private var stretch = false
    private let pad: CGFloat = 4

    var body: some View {
        let t = model.tabs, cell = (t.frame.width - pad * 2) / CGFloat(max(1, t.items.count)), on = finger == nil ? t.on : under
        ZStack(alignment: .topLeading) {
            pill
                .frame(width: cell, height: max(0, t.frame.height - pad * 2))
                .scaleEffect(x: finger != nil ? 1.1 : stretch ? 1.16 : 1, y: finger != nil ? 1.16 : stretch ? 0.92 : 1)
                .offset(x: pad + (finger ?? CGFloat(t.on) * cell), y: pad)
            HStack(spacing: 0) {
                ForEach(Array(t.items.enumerated()), id: \.element.id) { i, item in
                    HStack(spacing: 5) {
                        Text(item.icon).font(.system(size: 17)).scaleEffect(i == on ? 1.14 : 1)
                        Text(item.label).font(.system(size: 14, weight: i == on ? .semibold : .medium)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                    .foregroundStyle(i == on ? .primary : .secondary)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .contentShape(Rectangle())
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(item.label)
                    .accessibilityAddTraits(i == t.on ? [.isButton, .isSelected] : .isButton)
                    .accessibilityAction { choose(i) }
                }
            }.padding(pad)
        }
        .frame(width: t.frame.width, height: t.frame.height)
        .modifier(Glass())
        .contentShape(Capsule())
        .gesture(DragGesture(minimumDistance: 0)
            .onChanged { g in
                let x = min(max(0, g.location.x - pad - cell / 2), cell * CGFloat(t.items.count - 1))
                let i = min(max(0, Int((g.location.x - pad) / max(1, cell))), t.items.count - 1)
                if finger == nil || i != under { UISelectionFeedbackGenerator().selectionChanged() }
                under = i
                withAnimation(.spring(response: 0.28, dampingFraction: 0.74)) { finger = x }
            }
            .onEnded { _ in choose(under) })
        .animation(.spring(response: 0.42, dampingFraction: 0.7), value: t.on)
        .environment(\.colorScheme, t.light ? .light : .dark)
        .position(x: t.frame.midX, y: t.frame.midY)
        .opacity(t.visible ? 1 : 0)
        .allowsHitTesting(t.visible)
        .animation(.easeOut(duration: 0.18), value: t.visible)
    }

    private func choose(_ i: Int) {
        withAnimation(.spring(response: 0.42, dampingFraction: 0.7)) { finger = nil; stretch = true; model.select(i) }
        withAnimation(.spring(response: 0.5, dampingFraction: 0.55).delay(0.14)) { stretch = false }
    }

    /// A soft pill that turns into a clear lens while it's held, like the system tab bar.
    @ViewBuilder private var pill: some View {
        if #available(iOS 26.0, *), finger != nil { Capsule().fill(.clear).glassEffect(.clear.interactive(), in: .capsule) }
        else { Capsule().fill(.primary.opacity(0.16)) }
    }
}

private struct Glass: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 26.0, *) { content.glassEffect(.regular, in: .capsule) }
        else { content.background(.ultraThinMaterial, in: Capsule()).overlay(Capsule().strokeBorder(.white.opacity(0.2), lineWidth: 0.5)) }
    }
}
