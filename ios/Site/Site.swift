import Foundation

#if canImport(CryptoKit)
import CryptoKit
#else
import Crypto
#endif

/// The site's files in the app, as the Android app's Site.java: the pages, the scripts and the hikes' data come from the
/// phone; the forecasts, and what isn't here, from the site (SiteHandler.swift). The files are those packed in the app
/// (android/site_files_for_app.py) and, once the site has a later version, those that changed, downloaded in the
/// background into `folder` under their hash. A version is used as a whole, from the next start on, so its files always
/// fit together.
///
/// Foundation only, so that its tests run on Linux too (ios/Tests).
final class Site: @unchecked Sendable {
    /// Downloads a path of the site to a temporary file, or throws; the flag: only on Wi-Fi
    typealias Ask = @Sendable (_ path: String, _ wifiOnly: Bool) async throws -> URL

    struct Answer {
        let status: Int
        let headers: [String: String]
        let content: Data
    }

    struct Failure: Error, CustomStringConvertible {
        let description: String
        init(_ description: String) { self.description = description }
    }

    /// A version of the site: files.txt
    struct Version {
        var time = 0 // its commit's
        var hashes: [String: String] = [:] // of each path
        var sizes: [String: Int] = [:] // of each hash
        var paths: [String: String] = [:] // one with each hash
    }

    /// Where a file is in site.pack
    private struct Place {
        let offset: Int
        let length: Int
        let zipped: Bool
    }

    private struct Loaded {
        var version = Version()
        var places: [String: Place] = [:]
        var pack: Data = Data()
    }

    private static let mobileDataBytes = 20_000_000 // an update larger than this waits for Wi-Fi
    private static let downloads = 8 // at once

    private let packed: URL
    private let folder: URL
    private let ask: Ask
    private let lock = NSLock()
    private var loadedOnce: Loaded?
    private var updating = false
    private var newer = false

    /// packed: the folder with site.pack, pack.txt and files.txt; folder: for the downloaded files
    init(packed: URL, folder: URL, ask: @escaping Ask) {
        self.packed = packed
        self.folder = folder
        self.ask = ask
    }

    /// A later version is ready, for the next Site
    var hasNewer: Bool { lock.withLock { newer } }

    /// The commit time of the version in use
    var time: Int { loaded().version.time }

    // MARK: - Answering the page

    /// The file from the phone, or nil: to ask the site. Reads files: not for the main thread
    func answer(path: String, range: String?) -> Answer? {
        let site = loaded()
        var name = path
        while name.hasPrefix("/") { name.removeFirst() }
        if name.isEmpty { name = "index.html" }
        guard let hash = site.version.hashes[name], let content = content(site, hash) else { return nil }
        var headers = ["Content-Type": Self.type(name), "Cache-Control": "no-cache", "Accept-Ranges": "bytes"]
        guard let part = Self.range(range, size: content.count) else {
            headers["Content-Length"] = String(content.count)
            return Answer(status: 200, headers: headers, content: content)
        }
        headers["Content-Length"] = String(part.count)
        headers["Content-Range"] = "bytes \(part.lowerBound)-\(part.upperBound - 1)/\(content.count)"
        let start = content.startIndex
        // a copy: the pack's own bytes are only read, and only these
        return Answer(status: 206, headers: headers, content: Data(content[(start + part.lowerBound)..<(start + part.upperBound)]))
    }

    /// The bytes asked for (`bytes=from-to` or `bytes=from-`), or nil: the whole file
    static func range(_ header: String?, size: Int) -> Range<Int>? {
        guard let header, header.hasPrefix("bytes=") else { return nil }
        let ends = header.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
        guard ends.count == 2, let from = Int(ends[0]), from >= 0 else { return nil }
        guard let to = ends[1].isEmpty ? size - 1 : Int(ends[1]) else { return nil }
        let last = min(to, size - 1)
        return from <= last ? from..<(last + 1) : nil
    }

    private func content(_ site: Loaded, _ hash: String) -> Data? {
        guard let size = site.version.sizes[hash] else { return nil }
        guard let place = site.places[hash] else {
            // nil when it isn't there any more
            return try? Data(contentsOf: folder.appendingPathComponent(hash), options: .mappedIfSafe)
        }
        guard place.offset >= 0, place.length >= 0, place.offset + place.length <= site.pack.count else { return nil }
        let stored = site.pack[place.offset..<(place.offset + place.length)]
        return place.zipped ? unzip(stored, size: size) : stored
    }

    private static let types = [
        "html": "text/html; charset=utf-8",
        "js": "text/javascript; charset=utf-8",
        "mjs": "text/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8",
        "geojson": "application/geo+json; charset=utf-8",
        "webmanifest": "application/manifest+json; charset=utf-8",
        "svg": "image/svg+xml",
        "png": "image/png",
        "jpg": "image/jpeg",
        "webp": "image/webp",
        "wasm": "application/wasm",
        "woff2": "font/woff2",
        "xml": "application/xml",
        "md": "text/markdown; charset=utf-8",
    ]

    private static func type(_ name: String) -> String {
        types[(name as NSString).pathExtension.lowercased()] ?? "application/octet-stream"
    }

    // MARK: - The version in use

    private func loaded() -> Loaded {
        lock.withLock {
            if let loadedOnce { return loadedOnce }
            let site = load()
            loadedOnce = site
            return site
        }
    }

    private var list: URL { folder.appendingPathComponent("files.txt") }
    private var cleanMark: URL { folder.appendingPathComponent("clean") }

    private func load() -> Loaded {
        var site = Loaded()
        do {
            var places: [String: Place] = [:]
            for line in try Self.lines(packed.appendingPathComponent("pack.txt")) {
                let parts = line.split(separator: " ")
                guard parts.count == 4, let offset = Int(parts[1]), let length = Int(parts[2]) else { throw Failure("pack.txt: \(line)") }
                places[String(parts[0])] = Place(offset: offset, length: length, zipped: parts[3] == "1")
            }
            let version = try Self.read(packed.appendingPathComponent("files.txt"))
            // mapped, not read: 170 MB
            let pack = try Data(contentsOf: packed.appendingPathComponent("site.pack"), options: .alwaysMapped)
            site = Loaded(version: version, places: places, pack: pack)
        } catch {
            NSLog("WalterSite: the app's own files can't be read: all from the site: \(error)")
        }
        if FileManager.default.fileExists(atPath: list.path) {
            do {
                let downloaded = try Self.read(list)
                if downloaded.time > site.version.time {
                    site.version = downloaded
                } else {
                    try Data().write(to: cleanMark) // a newer app: nothing downloaded is used
                }
            } catch {
                NSLog("WalterSite: the update can't be read: the app's own files: \(error)")
            }
        }
        NSLog("WalterSite: version \(site.version.time), \(site.version.hashes.count) files")
        return site
    }

    /// Delete the version before's files, once: `clean` is there after an update. Else they may be a download that was cut off
    private func clean(_ site: Loaded) {
        let files = FileManager.default
        guard files.fileExists(atPath: cleanMark.path), let names = try? files.contentsOfDirectory(atPath: folder.path) else { return }
        for name in names where name != "files.txt" && name != "clean" {
            let used = site.version.sizes[name] != nil && site.places[name] == nil
            if !used { try? files.removeItem(at: folder.appendingPathComponent(name)) }
        }
        try? files.removeItem(at: cleanMark)
    }

    private static func lines(_ file: URL) throws -> [Substring] {
        try String(contentsOf: file, encoding: .utf8).split(separator: "\n")
    }

    static func read(_ file: URL) throws -> Version {
        let lines = try lines(file)
        guard let head = lines.first?.split(separator: " ").first, let time = Int(head) else { throw Failure("a list without a version") }
        var version = Version(time: time)
        for line in lines.dropFirst() {
            let parts = line.split(separator: " ", maxSplits: 2)
            guard parts.count == 3, let size = Int(parts[1]) else { throw Failure("files.txt: \(line)") }
            let (hash, path) = (String(parts[0]), String(parts[2]))
            // it names a file in `folder`
            guard hash.count == 64, hash.allSatisfy(\.isHexDigit) else { throw Failure("files.txt: \(line)") }
            version.hashes[path] = hash
            version.sizes[hash] = size
            version.paths[hash] = path
        }
        guard version.hashes["index.html"] != nil else { throw Failure("a list without index.html") }
        return version
    }

    // MARK: - A later one

    /// Look for a later version on the site and download what changed. One at a time
    func update() async {
        let start = lock.withLock {
            if newer || updating { return false }
            updating = true
            return true
        }
        guard start else { return }
        do {
            let ready = try await download()
            lock.withLock { newer = ready }
        } catch {
            NSLog("WalterSite: no update now: \(error)") // offline, or a deploy halfway: at the next look, with the files it already has
        }
        lock.withLock { updating = false }
    }

    private func download() async throws -> Bool {
        let site = loaded()
        clean(site)
        let files = FileManager.default

        // android/: the list the deploy makes is for both apps
        let now = Int(Date().timeIntervalSince1970 * 1000)
        let head = try await ask("android/version.txt?at=\(now)", false)
        defer { try? files.removeItem(at: head) }
        guard let first = try Self.lines(head).first?.split(separator: " ").first, let latest = Int(first) else { throw Failure("no version") }
        if latest <= site.version.time { return false }

        let nextList = try await ask("android/files.txt?at=\(latest)", false)
        defer { try? files.removeItem(at: nextList) }
        let next = try Self.read(nextList)
        if next.time != latest { throw Failure("the site is being deployed") }

        try files.createDirectory(at: folder, withIntermediateDirectories: true)
        let missing = next.sizes.keys.filter {
            site.places[$0] == nil && !files.fileExists(atPath: folder.appendingPathComponent($0).path)
        }
        let bytes = missing.reduce(0) { $0 + (next.sizes[$1] ?? 0) }
        NSLog("WalterSite: version \(latest): \(missing.count) files to download, \(bytes / 1_000_000) MB")
        try await downloadAll(missing, of: next, wifiOnly: bytes > Self.mobileDataBytes)

        try Data().write(to: cleanMark)
        try Data(contentsOf: nextList).write(to: list, options: .atomic)
        NSLog("WalterSite: version \(latest) is ready for the next start")
        return true
    }

    private func downloadAll(_ hashes: [String], of next: Version, wifiOnly: Bool) async throws {
        try await withThrowingTaskGroup(of: Void.self) { group in
            for (i, hash) in hashes.enumerated() {
                if i >= Self.downloads { try await group.next() }
                let path = next.paths[hash] ?? ""
                group.addTask { try await self.downloadFile(hash, path, wifiOnly: wifiOnly) }
            }
            try await group.waitForAll()
        }
    }

    private func downloadFile(_ hash: String, _ path: String, wifiOnly: Bool) async throws {
        guard let address = path.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) else { throw Failure(path) }
        // the hash in the address: past the caches, which may still have the file of the deploy before
        let part = try await ask("\(address)?v=\(hash.prefix(12))", wifiOnly)
        defer { try? FileManager.default.removeItem(at: part) }
        let digest = SHA256.hash(data: try Data(contentsOf: part, options: .mappedIfSafe))
        guard digest.map({ String(format: "%02x", $0) }).joined() == hash else { throw Failure("\(path) isn't the listed one") }
        try FileManager.default.moveItem(at: part, to: folder.appendingPathComponent(hash))
    }
}
