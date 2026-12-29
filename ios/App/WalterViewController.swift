import QuickLook
import UIKit
import WebKit

/// The whole app: the site in a web view, its files from the phone. Other sites open in their app or in Safari
final class WalterViewController: UIViewController {
    private static let away: TimeInterval = 60 * 60 // away this long, a later version is used without a restart

    private let handler = SiteHandler(site: Site.onPhone())
    private var webView: WKWebView!
    private var leftAt = Date()
    private var files: [ObjectIdentifier: URL] = [:] // of the downloads going on
    private var previewed: URL?

    override func loadView() {
        let settings = WKWebViewConfiguration()
        settings.setURLSchemeHandler(handler, forURLScheme: SiteHandler.scheme)
        settings.allowsInlineMediaPlayback = true
        webView = WKWebView(frame: .zero, configuration: settings)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.contentInsetAdjustmentBehavior = .never // the page keeps clear of the notch itself
        webView.isOpaque = false
        webView.backgroundColor = UIColor(named: "Background")
        #if DEBUG
        webView.isInspectable = true
        #endif
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        webView.load(URLRequest(url: SiteHandler.start))
    }

    /// The app comes to the front, also at its start
    func shown() {
        if handler.site.hasNewer, Date().timeIntervalSince(leftAt) > Self.away {
            handler.site = Site.onPhone()
            webView?.reload() // the same address: the hike that was open still is
        }
        let site = handler.site
        Task.detached(priority: .utility) { await site.update() }
    }

    func left() {
        leftAt = Date()
    }

    private func openOutside(_ url: URL) {
        // a page of Walter's own in a new tab (the licences, the cartography): the site's
        guard let url = url.scheme == SiteHandler.scheme ? SiteHandler.onSite(url) : url else { return }
        UIApplication.shared.open(url)
    }

    private func ask(_ message: String, cancel: Bool, done: @escaping @MainActor (Bool) -> Void) {
        // WebKit throws when it isn't answered
        guard presentedViewController == nil, view.window != nil else { return done(false) }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        if cancel { alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done(false) }) }
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in done(true) })
        present(alert, animated: true)
    }
}

// MARK: - Links

extension WalterViewController: WKNavigationDelegate {
    func webView(
        _ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
    ) {
        if action.shouldPerformDownload { return decisionHandler(.download) }
        // a new tab (createWebViewWith opens it), or in a frame, as the feedback form
        guard let frame = action.targetFrame, frame.isMainFrame, let url = action.request.url else { return decisionHandler(.allow) }
        if url.scheme == SiteHandler.scheme || url.scheme == "about" { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        openOutside(url)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    /// iOS stops the page of an app in the background when it needs the memory
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

extension WalterViewController: WKUIDelegate {
    func webView(
        _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = action.request.url { openOutside(url) }
        return nil
    }

    func webView(
        _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping @MainActor () -> Void
    ) {
        ask(message, cancel: false) { _ in completionHandler() }
    }

    func webView(
        _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping @MainActor (Bool) -> Void
    ) {
        ask(message, cancel: true, done: completionHandler)
    }
}

// MARK: - Downloads: My Hikes' file, a GPX track, the Flyover's film, the calendar's event

extension WalterViewController: WKDownloadDelegate {
    func download(
        _ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename name: String,
        completionHandler: @escaping @MainActor (URL?) -> Void
    ) {
        // a folder of its own: WebKit doesn't write over a file
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent(name)
        files[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = files.removeValue(forKey: ObjectIdentifier(download)), presentedViewController == nil else { return }
        if file.pathExtension.lowercased() == "ics" {
            previewed = file // the preview adds it to the calendar; the share sheet can't
            let preview = QLPreviewController()
            preview.dataSource = self
            present(preview, animated: true)
        } else {
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            // an iPad shows it from a place
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
            sheet.popoverPresentationController?.permittedArrowDirections = []
            present(sheet, animated: true)
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        files.removeValue(forKey: ObjectIdentifier(download))
        ask("The file couldn't be saved.", cancel: false) { _ in }
    }
}

extension WalterViewController: QLPreviewControllerDataSource {
    func numberOfPreviewItems(in controller: QLPreviewController) -> Int { previewed == nil ? 0 : 1 }

    func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        (previewed ?? URL(fileURLWithPath: "/")) as NSURL
    }
}
