/** The profile's points split into runs, walked or not: each run's indices, consecutive runs sharing an end */
export function runs(count: number, stepM: number, legs: { from_m: number; to_m: number }[]): { walked: boolean; from: number; to: number }[] {
  const out: { walked: boolean; from: number; to: number }[] = []
  for (let i = 0; i < count - 1; i++) {
    const mid = (i + 0.5) * stepM
    const walked = !legs.some((leg) => mid >= leg.from_m && mid <= leg.to_m)
    const last = out[out.length - 1]
    if (last && last.walked === walked) last.to = i + 1
    else out.push({ walked, from: i, to: i + 1 })
  }
  return out
}
