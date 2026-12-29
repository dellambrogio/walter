// Asks the browser to keep what's stored here (My Hikes): without that it may clear a site's data when the disk runs low, or
// when it hasn't been visited for a while. It decides by itself or asks the visitor, so only once there's something to keep.

export async function keepStorage(): Promise<boolean> {
  try {
    const { storage } = navigator
    return (await storage.persisted()) || (await storage.persist())
  } catch {
    return false // not offered here (an old browser, no https): kept as before
  }
}
