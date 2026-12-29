import Foundation

extension Site {
    /// The site's files on this phone: those in the app, and the updates in Application Support, not in its backups
    static func onPhone() -> Site {
        let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        var folder = support.appendingPathComponent("site", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? folder.setResourceValues(values)
        return Site(packed: Bundle.main.bundleURL.appendingPathComponent("site", isDirectory: true), folder: folder, ask: ask)
    }

    private static let session: URLSession = {
        let settings = URLSessionConfiguration.ephemeral // no cache: each file is kept by Site
        settings.requestCachePolicy = .reloadIgnoringLocalAndRemoteCacheData
        settings.timeoutIntervalForRequest = 30
        settings.httpMaximumConnectionsPerHost = 8
        return URLSession(configuration: settings)
    }()

    @Sendable private static func ask(_ path: String, _ wifiOnly: Bool) async throws -> URL {
        guard let url = URL(string: "https://\(SiteHandler.host)/\(path)") else { throw URLError(.badURL) }
        var request = URLRequest(url: url)
        if wifiOnly {
            request.allowsExpensiveNetworkAccess = false // mobile data, a phone's hotspot
            request.allowsConstrainedNetworkAccess = false // Low Data Mode
        }
        let (file, response) = try await session.download(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard status == 200 else {
            try? FileManager.default.removeItem(at: file)
            throw Failure("\(path): \(status)")
        }
        return file
    }
}
