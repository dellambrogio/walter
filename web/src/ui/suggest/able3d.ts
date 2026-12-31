// Whether this device makes the cards' pictures in 3D: any in a wide window; a phone that's strong enough on a quick connection (as far as
// the browser says: Safari says little), and only as long as its pictures come quickly

/** ms a phone may take for a picture; more, so many times in a row, and it makes no more this visit */
const SLOW_MS = 6000
const SLOW_TIMES = 2

type Device = { deviceMemory?: number; hardwareConcurrency?: number; connection?: { saveData?: boolean; effectiveType?: string } }

/** By what the browser says of the phone; what it doesn't say isn't held against it */
export function phoneMay({ deviceMemory = 8, hardwareConcurrency = 8, connection }: Device): boolean {
  return deviceMemory >= 4 && hardwareConcurrency >= 4 && (connection?.effectiveType ?? '4g') === '4g'
}

let graphics: boolean | undefined
/** WebGL on a real graphics chip, not worked out by the processor */
function hasGraphics(): boolean {
  if (graphics === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    graphics = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext() // phones have few to give
  }
  return graphics
}

let slow = 0
/** How long a phone's picture took; Infinity when it never came */
export function took(ms: number) {
  slow = ms > SLOW_MS ? slow + 1 : 0
}

export function able3d(wide: boolean): boolean {
  const device = navigator as Device
  if (device.connection?.saveData) return false
  return wide || (slow < SLOW_TIMES && phoneMay(device) && hasGraphics())
}
