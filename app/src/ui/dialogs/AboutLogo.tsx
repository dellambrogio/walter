import { useEffect, useState } from 'react'

// The identity's own files (doc/typography/corporate-identity.md), in its order: black, white, red, green, camouflage
const FILES = import.meta.glob<string>('../../../../doc/typography/logos/walter-wordmark-*-animated.svg', { eager: true, query: '?url', import: 'default' })
const LOGOS = ['black', 'light', 'red', 'green', 'camo', 'camo-pink', 'rainbow'].map((name) => FILES[`../../../../doc/typography/logos/walter-wordmark-${name}-animated.svg`])
const EVERY_MS = 7000

/** Walter's animated logo (its + turns, unless reduced motion is asked for) in one of its colours, picked at random, then the next one every 7 seconds, fading over (dialogs.css) */
export function AboutLogo() {
  const [shown, setShown] = useState(() => Math.floor(Math.random() * LOGOS.length))
  useEffect(() => {
    const timer = setInterval(() => setShown((i) => (i + 1) % LOGOS.length), EVERY_MS)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="about-logo" role="img" aria-label="Walter">
      {LOGOS.map((src, i) => <img key={src} src={src} alt="" className={i === shown ? 'on' : undefined} />)}
    </div>
  )
}
