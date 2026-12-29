// swift-tools-version:5.9
// Only for the tests of ios/Site (`just test-ios`): the app itself is Walter.xcodeproj
import PackageDescription

#if os(Linux)
// what Apple's systems have built in
let packages: [Package.Dependency] = [.package(url: "https://github.com/apple/swift-crypto.git", from: "3.0.0")]
let needs: [Target.Dependency] = [.product(name: "Crypto", package: "swift-crypto"), "zlib"]
let more: [Target] = [.systemLibrary(name: "zlib", path: "zlib")]
#else
let packages: [Package.Dependency] = []
let needs: [Target.Dependency] = []
let more: [Target] = []
#endif

let package = Package(
    name: "WalterSite",
    platforms: [.macOS(.v14)],
    dependencies: packages,
    targets: more + [
        .target(name: "Site", dependencies: needs, path: "Site"),
        .testTarget(name: "SiteTests", dependencies: ["Site"], path: "Tests"),
    ]
)
