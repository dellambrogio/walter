import Foundation
import zlib

/// The content of a gzip file, or nil when it isn't one of this size
func unzip(_ zipped: Data, size: Int) -> Data? {
    guard size > 0, !zipped.isEmpty else { return nil }
    var stream = z_stream()
    // 15 + 16: a gzip header, the largest window
    guard inflateInit2_(&stream, 31, ZLIB_VERSION, Int32(MemoryLayout<z_stream>.size)) == Z_OK else { return nil }
    defer { inflateEnd(&stream) }
    var content = Data(count: size)
    let done = zipped.withUnsafeBytes { (from: UnsafeRawBufferPointer) in
        content.withUnsafeMutableBytes { (to: UnsafeMutableRawBufferPointer) in
            stream.next_in = UnsafeMutablePointer(mutating: from.bindMemory(to: Bytef.self).baseAddress)
            stream.avail_in = uInt(from.count)
            stream.next_out = to.bindMemory(to: Bytef.self).baseAddress
            stream.avail_out = uInt(to.count)
            return inflate(&stream, Z_FINISH)
        }
    }
    return done == Z_STREAM_END && Int(stream.total_out) == size ? content : nil
}
