// A second swisstopo vector style (the winter map) drawn in the same map as the light one: its layers are added
// next to the light map's, hidden until chosen, with their ids, sources and images made its own, so switching base
// map is only showing some layers and hiding others (no setStyle: our layers, icons and terrain stay as they are)

import type { ExpressionSpecification, LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl'

// The paint and layout properties that name an image of the style's sprite
const IMAGE_PROPS = ['icon-image', 'fill-pattern', 'line-pattern', 'background-pattern', 'fill-extrusion-pattern'] as const

/** An image name, or an expression giving one, pointing at the sprite added under `sprite` (MapLibre's
 *  "sprite:image"). Handles plain names and match, case, step, coalesce and image expressions; '' stays '' (no
 *  image); anything else is left as it is. */
export function prefixImages(value: unknown, sprite: string): unknown {
  const p = (v: unknown) => prefixImages(v, sprite)
  if (typeof value === 'string') return value ? `${sprite}:${value}` : value
  if (!Array.isArray(value) || typeof value[0] !== 'string') return value
  const [op, ...args] = value as [string, ...unknown[]]
  switch (op) {
    case 'match': // input, label, output, label, output, …, fallback
      return [op, args[0], ...args.slice(1).map((a, i, all) => (i % 2 === 1 || i === all.length - 1 ? p(a) : a))]
    case 'case': // condition, output, …, fallback
      return [op, ...args.map((a, i) => (i % 2 === 1 || i === args.length - 1 ? p(a) : a))]
    case 'step': // input, output, stop, output, …
      return [op, args[0], ...args.slice(1).map((a, i) => (i % 2 === 0 ? p(a) : a))]
    case 'coalesce':
    case 'image':
      return [op, ...args.map(p)]
    default:
      return value
  }
}

// Two sources serve the same tiles: same kind, same TileJSON or tile urls
const sameTiles = (a: SourceSpecification, b: SourceSpecification) => {
  const where = (s: SourceSpecification) => JSON.stringify([s.type, 'url' in s ? s.url : undefined, 'tiles' in s ? s.tiles : undefined])
  return where(a) === where(b)
}

/** The style's sources and layers to add to a map that already has `existing` sources: layer ids prefixed with
 *  `id/`, images from the sprite added as `id`, its sources reused when the map has the same one (same id and url,
 *  as the light and winter maps share their tiles) and else added as `id/source`. */
export function vectorLayers(style: StyleSpecification, id: string, existing: Record<string, SourceSpecification>) {
  const sources: Record<string, SourceSpecification> = {}
  const sourceId: Record<string, string> = {}
  for (const [name, source] of Object.entries(style.sources)) {
    const same = !!existing[name] && sameTiles(existing[name], source)
    sourceId[name] = same ? name : `${id}/${name}`
    if (!same) sources[sourceId[name]] = source
  }
  const layers = style.layers.map((layer) => {
    const out = { ...layer, id: `${id}/${layer.id}` } as LayerSpecification & { source?: string; layout?: Record<string, unknown>; paint?: Record<string, unknown> }
    if ('source' in layer && typeof layer.source === 'string') out.source = sourceId[layer.source] ?? layer.source
    for (const part of ['layout', 'paint'] as const) {
      const props = (layer as { [k in typeof part]?: Record<string, unknown> })[part]
      if (!props) continue
      const copy = { ...props }
      for (const prop of IMAGE_PROPS) if (prop in copy) copy[prop] = prefixImages(copy[prop], id) as ExpressionSpecification
      out[part] = copy
    }
    return out as LayerSpecification
  })
  // The sprite to add as `id`: a single one, or the default of several (images of the others would need their own
  // prefix: none of swisstopo's styles has them)
  const sprite = typeof style.sprite === 'string' ? style.sprite : style.sprite?.find((s) => s.id === 'default')?.url
  return { sources, layers, sprite }
}
