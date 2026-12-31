let last: { url: string; image: Promise<HTMLImageElement | null> } | null = null

/** A picture that may be drawn on a canvas and saved from it; the last one is kept. null when it can't be loaded */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (last?.url === url) return last.image
  const image = new Promise<HTMLImageElement | null>((done) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => done(img)
    img.onerror = () => {
      last = null // asked again the next time
      done(null)
    }
    img.src = url
  })
  last = { url, image }
  return image
}
