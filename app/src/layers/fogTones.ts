// The fog's and the clouds' colours on each base map: one grey can't stand out on both a white map and dark aerial
// photos. Used by the fog's 2D tiles (fog.ts), its 3D surfaces (fogSea.ts), the clouds' shaders (clouds.ts) and the
// legend's swatches (MapLegend.tsx).

type Rgb = readonly [number, number, number]

export type FogTone = {
  /** In the tiles' addresses, so a base map in another tone gets tiles of its own */
  id: string
  /** 2D: under the fog, and how opaque */
  fog: Rgb
  fogAlpha: number
  /** 2D: overcast as cloud cover, lighter and darker in patches (cloudNoise) as clouds seen from above */
  overcastLight: Rgb
  overcastShade: Rgb
  overcastAlpha: number
  /** 3D: the sea of fog, and the overcast's cloud deck, a little greyer: cloud seen from above, no sun on it */
  sea: Rgb
  deck: Rgb
  /** Clouds: what their greys are multiplied by (the rain's and the storms' stay dark), and their opacity */
  cloudTint: Rgb
  cloudDensity: number
}

/** National Map: a cool mid grey, see-through enough for the map's own labels, which are under it */
const MID: FogTone = {
  id: 'mid',
  fog: [167, 175, 186], fogAlpha: 0.75,
  overcastLight: [205, 209, 216], overcastShade: [150, 157, 168], overcastAlpha: 0.68,
  sea: [185, 191, 200], deck: [175, 180, 190],
  cloudTint: [1, 1, 1], cloudDensity: 1,
}

/** Light Base Map, Winter Base Map and National Map Winter, nearly white: darker. The clouds less so than the fog, to keep the rain's clouds the darkest */
const DARK: FogTone = {
  id: 'dark',
  fog: [124, 132, 144], fogAlpha: 0.78,
  overcastLight: [168, 174, 183], overcastShade: [112, 119, 131], overcastAlpha: 0.74,
  sea: [140, 147, 158], deck: [130, 137, 148],
  cloudTint: [0.85, 0.855, 0.87], cloudDensity: 1.15,
}

/** Imagery Base Map, dark photos: near white, as fog looks from the air */
const WHITE: FogTone = {
  id: 'white',
  fog: [232, 238, 245], fogAlpha: 0.8,
  overcastLight: [246, 248, 251], overcastShade: [205, 212, 222], overcastAlpha: 0.76,
  sea: [236, 240, 246], deck: [226, 231, 238],
  cloudTint: [1.17, 1.17, 1.16], cloudDensity: 1.25,
}

const BY_BASE: Record<string, FogTone> = { light: DARK, winter: DARK, 'color-winter': DARK, aerial: WHITE }

/** The tone for a base map (basemaps.ts' ids) */
export const fogTone = (base: string): FogTone => BY_BASE[base] ?? MID

/** The tone of an id, as in a tile's address */
export const toneById = (id: string): FogTone => [MID, DARK, WHITE].find((t) => t.id === id) ?? MID

/** The clouds' lightest grey (clouds.ts), 0-1 */
export const CLOUD_GREY: Rgb = [0.8, 0.82, 0.85]
