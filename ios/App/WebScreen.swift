import SwiftUI
import WebKit

/// Shows the app's pages and passes messages between them and the iPhone.
/// Pages call `NativeApp.post({ type: ... })`; it is only there inside this app.
@MainActor
final class WebModel: NSObject, ObservableObject {
    let home: URL
    @Published var failed = false
    @Published var loaded = false
    @Published var file: SharedFile?
    @Published var tabs = TabState()
    var onMessage: (([String: Any]) -> Void)?
    var onLoad: (() -> Void)?
    private(set) var webView: WKWebView!
    private var downloads: [ObjectIdentifier: URL] = [:]

    init(home: URL, tabs selector: String) {
        self.home = home
        super.init()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let bridge = """
        (function () {
          if (window.NativeApp) return;
          var h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native;
          if (!h) return;
          window.NativeApp = { v: 1, post: function (m) { h.postMessage(m); } };
          try { Object.defineProperty(navigator, "vibrate", { configurable: true, value: function () { h.postMessage({ type: "haptic" }); return true; } }); } catch (e) {}
          try { Object.defineProperty(navigator, "standalone", { configurable: true, get: function () { return true; } }); } catch (e) {}
        })();
        """
        config.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        config.userContentController.addUserScript(WKUserScript(source: TabState.script(selector: selector), injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(WeakHandler(self), name: "native")
        let v = WKWebView(frame: .zero, configuration: config)
        v.isOpaque = false
        v.backgroundColor = .clear
        v.scrollView.backgroundColor = .clear
        v.scrollView.contentInsetAdjustmentBehavior = .never
        v.scrollView.bounces = false
        v.navigationDelegate = self
        v.uiDelegate = self
        webView = v
        load()
    }

    func load() {
        failed = false
        webView.load(URLRequest(url: home, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 20))
    }

    func isOurs(_ url: URL?) -> Bool { url?.scheme == "https" && url?.host == home.host }

    fileprivate func receive(_ message: WKScriptMessage) {
        guard message.frameInfo.securityOrigin.host == home.host, let body = message.body as? [String: Any] else { return }
        if body["type"] as? String == "haptic" { UINotificationFeedbackGenerator().notificationOccurred(.success); return }
        if body["type"] as? String == "tabs" {
            if message.frameInfo.isMainFrame, let t = TabState(body), t != tabs { tabs = t }
            return
        }
        onMessage?(body)
    }

    func select(_ i: Int) {
        guard tabs.items.indices.contains(i) else { return }
        tabs.on = i
        webView.callAsyncJavaScript("window.__nativeTab && window.__nativeTab(id)", arguments: ["id": tabs.items[i].id], in: nil, in: .page)
    }
}

struct SharedFile: Identifiable { let url: URL; var id: String { url.path } }

/// The content controller keeps its handler alive, so it holds this instead of the model.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var model: WebModel?
    init(_ model: WebModel) { self.model = model }
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) { model?.receive(message) }
}

extension WebModel: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { decisionHandler(.download); return }
        let url = action.request.url
        if isOurs(url) || ["about", "blob", "data"].contains(url?.scheme ?? "") { decisionHandler(.allow); return }
        if let url, action.navigationType == .linkActivated { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
        return nil
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loaded = true; failed = false; onLoad?() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { failed = true }
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }

    // The iPhone has already asked about the camera and microphone, so the page doesn't ask a second time.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == home.host ? .grant : .deny)
    }

    // Backup files made by the page go to the share sheet.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor (URL?) -> Void) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent((suggestedFilename as NSString).lastPathComponent)
        downloads[ObjectIdentifier(download)] = url
        completionHandler(url)
    }
    func downloadDidFinish(_ download: WKDownload) {
        if let url = downloads.removeValue(forKey: ObjectIdentifier(download)) { file = SharedFile(url: url) }
    }
}

struct WebView: UIViewRepresentable {
    let model: WebModel
    func makeUIView(context: Context) -> WKWebView { model.webView }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

struct ShareSheet: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: [url], applicationActivities: nil) }
    func updateUIViewController(_ c: UIActivityViewController, context: Context) {}
}

/// The whole screen: the pages, or a retry screen when there's no internet.
struct WebScreen: View {
    @ObservedObject var model: WebModel
    let name: String
    var body: some View {
        ZStack {
            Color("LaunchBG").ignoresSafeArea()
            WebView(model: model).ignoresSafeArea().opacity(model.failed ? 0 : 1)
            // The page measures from the screen's edges, so the bar does too.
            if !model.failed, !model.tabs.items.isEmpty { GeometryReader { _ in GlassTabs(model: model) }.ignoresSafeArea() }
            if model.failed {
                VStack(spacing: 14) {
                    Image(systemName: "wifi.slash").font(.system(size: 44)).foregroundStyle(.secondary)
                    Text("\(name) can't reach the internet").font(.title3.bold())
                    Text("Check your connection, then try again.").foregroundStyle(.secondary)
                    Button("Try again") { model.load() }.buttonStyle(.borderedProminent).controlSize(.large)
                }.multilineTextAlignment(.center).padding()
            } else if !model.loaded {
                ProgressView().controlSize(.large)
            }
        }
        .sheet(item: $model.file) { ShareSheet(url: $0.url) }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in if model.failed { model.load() } }
    }
}
