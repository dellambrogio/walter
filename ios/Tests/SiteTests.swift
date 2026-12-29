import XCTest

@testable import Site

#if canImport(CryptoKit)
import CryptoKit
#else
import Crypto
#endif

/// The deployed site: its answers, and what was asked
private final class FakeSite: @unchecked Sendable {
    private let lock = NSLock()
    private var files: [String: Data] = [:]
    private var asked: [(path: String, wifiOnly: Bool)] = []

    func put(_ path: String, _ content: Data) { lock.withLock { files[path] = content } }
    var requests: [(path: String, wifiOnly: Bool)] { lock.withLock { asked } }

    func ask(_ address: String, _ wifiOnly: Bool) throws -> URL {
        let path = String(address.split(separator: "?")[0]).removingPercentEncoding!
        let content: Data? = lock.withLock {
            asked.append((path, wifiOnly))
            return files[path]
        }
        guard let content else { throw Site.Failure("404 \(path)") }
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try content.write(to: file)
        return file
    }

    func deploy(_ time: Int, _ content: [String: Data]) {
        for (path, data) in content { put(path, data) }
        put("android/version.txt", Data("\(time) abc\n".utf8))
        put("android/files.txt", list(time, content))
    }
}

private func sha256(_ data: Data) -> String { SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined() }

private func list(_ time: Int, _ content: [String: Data]) -> Data {
    Data((["\(time) abc"] + content.map { "\(sha256($1)) \($1.count) \($0)" }).joined(separator: "\n").appending("\n").utf8)
}

final class SiteTests: XCTestCase {
    private var dir: URL!
    private let web = FakeSite()
    private let old = ["index.html": Data("old page".utf8), "data/my hikes.json": Data("[1]".utf8), "data/s.pmtiles": Data(0...99)]

    override func setUpWithError() throws {
        dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try pack(100)
    }

    override func tearDownWithError() throws { try FileManager.default.removeItem(at: dir) }

    private var folder: URL { dir.appendingPathComponent("site") }

    private func pack(_ time: Int) throws {
        let packed = dir.appendingPathComponent("packed")
        try FileManager.default.createDirectory(at: packed, withIntermediateDirectories: true)
        var all = Data()
        var places = ""
        for (_, content) in old {
            places += "\(sha256(content)) \(all.count) \(content.count) 0\n"
            all.append(content)
        }
        try all.write(to: packed.appendingPathComponent("site.pack"))
        try Data(places.utf8).write(to: packed.appendingPathComponent("pack.txt"))
        try list(time, old).write(to: packed.appendingPathComponent("files.txt"))
    }

    private func site() -> Site {
        let web = web
        return Site(packed: dir.appendingPathComponent("packed"), folder: folder) { try web.ask($0, $1) }
    }

    func testAnswersFromThePhone() throws {
        let site = site()
        let page = try XCTUnwrap(site.answer(path: "/", range: nil))
        XCTAssertEqual(page.status, 200)
        XCTAssertEqual(page.content, old["index.html"])
        XCTAssertEqual(page.headers["Content-Type"], "text/html; charset=utf-8")
        XCTAssertEqual(site.answer(path: "/data/my hikes.json", range: nil)?.content, Data("[1]".utf8))
        XCTAssertNil(site.answer(path: "/data/fog/index.json", range: nil)) // from the site
    }

    func testAnswersAPartOfAFile() throws {
        let part = try XCTUnwrap(site().answer(path: "/data/s.pmtiles", range: "bytes=10-19"))
        XCTAssertEqual(part.status, 206)
        XCTAssertEqual(part.content, Data(10...19))
        XCTAssertEqual(part.headers["Content-Range"], "bytes 10-19/100")
        XCTAssertEqual(part.headers["Content-Length"], "10")
        XCTAssertEqual(Site.range("bytes=90-", size: 100), 90..<100)
        XCTAssertEqual(Site.range("bytes=90-500", size: 100), 90..<100)
        XCTAssertNil(Site.range("bytes=100-", size: 100))
        XCTAssertNil(Site.range("bytes=-5", size: 100))
        XCTAssertNil(Site.range(nil, size: 100))
    }

    func testAnUpdateIsUsedAsAWholeFromTheNextStart() async throws {
        let new = ["index.html": Data("new page".utf8), "data/my hikes.json": Data("[2]".utf8), "data/s.pmtiles": old["data/s.pmtiles"]!]
        web.deploy(200, new)
        let first = site()
        await first.update()
        XCTAssertTrue(first.hasNewer)
        XCTAssertEqual(first.answer(path: "/", range: nil)?.content, old["index.html"])
        XCTAssertFalse(web.requests.contains { $0.path == "data/s.pmtiles" }) // unchanged: not downloaded
        let second = site()
        XCTAssertEqual(second.time, 200)
        for (path, content) in new { XCTAssertEqual(second.answer(path: "/" + path, range: nil)?.content, content) }
        await second.update()
        XCTAssertFalse(second.hasNewer)

        // the one after deletes the files of the one before
        web.deploy(300, new.merging(["index.html": Data("newest".utf8)]) { $1 })
        await second.update()
        let third = site()
        await third.update()
        XCTAssertEqual(third.answer(path: "/", range: nil)?.content, Data("newest".utf8))
        let names = Set(try FileManager.default.contentsOfDirectory(atPath: folder.path))
        XCTAssertEqual(names, ["files.txt", sha256(Data("newest".utf8)), sha256(Data("[2]".utf8))])
    }

    func testAnUpdateCutOffGoesOnLater() async throws {
        let new = ["index.html": Data("new page".utf8), "a.js": Data("a".utf8)]
        web.deploy(200, new)
        web.put("a.js", Data("another deploy's".utf8))
        let site = site()
        await site.update()
        XCTAssertFalse(site.hasNewer)
        XCTAssertEqual(self.site().time, 100)
        web.put("a.js", Data("a".utf8))
        await site.update()
        XCTAssertTrue(site.hasNewer)
    }

    func testABigUpdateWaitsForWifi() async throws {
        web.deploy(200, ["index.html": Data("new".utf8), "big.bin": Data(count: 20_000_001)])
        await site().update()
        XCTAssertEqual(web.requests.map(\.wifiOnly), [false, false, true, true])
    }

    func testANewerAppIsUsedOverAnOldDownload() async throws {
        web.deploy(200, ["index.html": Data("new page".utf8)])
        await site().update()
        try pack(300)
        let site = site()
        XCTAssertEqual(site.answer(path: "/", range: nil)?.content, old["index.html"])
        await site.update()
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: folder.path), ["files.txt"])
    }

    func testAListCannotNameAnotherFolder() throws {
        let file = dir.appendingPathComponent("bad.txt")
        try Data("1 a\n../../x 3 index.html\n".utf8).write(to: file)
        XCTAssertThrowsError(try Site.read(file))
    }

    /// The pack `just ios` and `just android` make, whole: WALTER_PACK=<folder>
    func testTheRealPack() throws {
        guard let path = ProcessInfo.processInfo.environment["WALTER_PACK"] else { throw XCTSkip("no WALTER_PACK") }
        let packed = URL(fileURLWithPath: path)
        let site = Site(packed: packed, folder: folder) { path, _ in throw Site.Failure(path) }
        let version = try Site.read(packed.appendingPathComponent("files.txt"))
        for (path, expected) in version.hashes where version.sizes[expected] != 0 {
            guard let answer = site.answer(path: "/" + path, range: nil) else { return XCTFail("\(path): no answer") }
            guard sha256(answer.content) == expected else { return XCTFail("\(path): another content") }
        }
    }
}
