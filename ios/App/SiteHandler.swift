import Foundation
import WebKit

/// Answers the page's requests to walter://heywalter.ch: from the phone (Site.swift), else from https://heywalter.ch.
/// A scheme of our own, as iOS doesn't let an app answer https. The host is the site's, for what checks it (analytics.ts).
final class SiteHandler: NSObject, WKURLSchemeHandler {
    nonisolated static let scheme = "walter"
    nonisolated static let host = "heywalter.ch"
    nonisolated static let start = URL(string: "\(scheme)://\(host)/")!

    /// The version in use. Main thread only, as all of this but the reading
    var site: Site

    private let reading = DispatchQueue(label: "site-read", qos: .userInitiated, attributes: .concurrent)
    private var asked: [ObjectIdentifier: URLSessionDataTask?] = [:] // the tasks not answered yet: WebKit throws when a stopped one is

    init(site: Site) {
        self.site = site
    }

    /// The same address on the site
    nonisolated static func onSite(_ url: URL) -> URL? {
        var parts = URLComponents(url: url, resolvingAgainstBaseURL: false)
        parts?.scheme = "https"
        return parts?.url
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task)
        asked[id] = .some(nil)
        let request = task.request
        guard let url = request.url, url.host == Self.host else {
            fail(task, URLError(.unsupportedURL))
            return
        }
        let range = request.value(forHTTPHeaderField: "Range")
        let get = (request.httpMethod ?? "GET") == "GET"
        let site = site
        reading.async {
            let answer = get ? site.answer(path: url.path, range: range) : nil
            DispatchQueue.main.async {
                guard self.asked[id] != nil else { return }
                if let answer {
                    self.finish(task, url, answer.status, answer.headers, answer.content)
                } else {
                    self.askSite(task, url, range: range)
                }
            }
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        if let download = asked.removeValue(forKey: ObjectIdentifier(task)) { download?.cancel() }
    }

    private func askSite(_ task: WKURLSchemeTask, _ url: URL, range: String?) {
        guard let address = Self.onSite(url) else { return fail(task, URLError(.badURL)) }
        let id = ObjectIdentifier(task)
        var request = URLRequest(url: address, cachePolicy: task.request.cachePolicy, timeoutInterval: 60)
        request.httpMethod = task.request.httpMethod
        if let range {
            request.setValue(range, forHTTPHeaderField: "Range")
            request.setValue("identity", forHTTPHeaderField: "Accept-Encoding") // a part of the file, not of its gzip
        }
        let download = URLSession.shared.dataTask(with: request) { content, response, error in
            DispatchQueue.main.async {
                guard self.asked[id] != nil else { return }
                guard let content, let response = response as? HTTPURLResponse else {
                    return self.fail(task, error ?? URLError(.badServerResponse))
                }
                var headers: [String: String] = [:]
                for (name, value) in response.allHeaderFields {
                    guard let name = name as? String, let value = value as? String else { continue }
                    // URLSession has unzipped it already
                    if !["content-encoding", "content-length", "transfer-encoding"].contains(name.lowercased()) { headers[name] = value }
                }
                headers["Content-Length"] = String(content.count)
                self.finish(task, url, response.statusCode, headers, content)
            }
        }
        asked[id] = .some(download)
        download.resume()
    }

    private func finish(_ task: WKURLSchemeTask, _ url: URL, _ status: Int, _ headers: [String: String], _ content: Data) {
        guard let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else {
            return fail(task, URLError(.badServerResponse))
        }
        asked.removeValue(forKey: ObjectIdentifier(task))
        task.didReceive(response)
        task.didReceive(content)
        task.didFinish()
    }

    private func fail(_ task: WKURLSchemeTask, _ error: Error) {
        asked.removeValue(forKey: ObjectIdentifier(task))
        task.didFailWithError(error)
    }
}
