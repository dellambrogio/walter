// Half of a layer's opacity, whatever form it takes: a number, unset (1), a zoom curve (interpolate or step, which
// must stay at the top: their outputs are halved), a legacy function's stops, or any other expression (times 0.5)
export function halfOpacity(value: unknown): unknown {
  if (value == null) return 0.5
  if (typeof value === 'number') return value / 2
  if (Array.isArray(value)) {
    const [op] = value
    if (op === 'interpolate' || op === 'interpolate-hcl' || op === 'interpolate-lab') {
      // [op, interpolation, input, stop, output, stop, output, …]
      return value.map((v, i) => (i >= 4 && i % 2 === 0 ? halfOpacity(v) : v))
    }
    if (op === 'step') {
      // ['step', input, output, stop, output, …]
      return value.map((v, i) => (i >= 2 && i % 2 === 0 ? halfOpacity(v) : v))
    }
    if (op === 'literal') return typeof value[1] === 'number' ? value[1] / 2 : value
    return ['*', 0.5, value]
  }
  if (typeof value === 'object' && Array.isArray((value as { stops?: unknown }).stops)) {
    const f = value as { stops: [unknown, unknown][] }
    return { ...f, stops: f.stops.map(([z, v]) => [z, typeof v === 'number' ? v / 2 : v]) }
  }
  return 0.5
}
