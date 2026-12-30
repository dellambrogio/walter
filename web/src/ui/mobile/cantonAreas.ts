// Where each canton is, for the phone's overview: the middle of its area and its bounds, in km in the Swiss coordinates (from
// swissBOUNDARIES3D, © swisstopo)

import { toWgs84 } from '../../data_providers/swisstopo/geo'
import type { BBox, LonLat } from '../../data_providers/swisstopo/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'

const AREAS: Record<string, { at: [number, number]; box: [number, number, number, number] }> = {
  AG: { at: [2656.4, 1256.1], box: [2620.7, 1221.2, 2676.8, 1274.8] },
  AI: { at: [2748.6, 1241.3], box: [2741.4, 1233.3, 2764.4, 1257] },
  AR: { at: [2739, 1246.9], box: [2732.4, 1234.6, 2765.3, 1259.7] },
  BE: { at: [2619.2, 1168.3], box: [2556.2, 1130.6, 2677.7, 1243.8] },
  BL: { at: [2626.1, 1253.1], box: [2591.4, 1243.1, 2639.5, 1268.2] },
  BS: { at: [2611.6, 1267.6], box: [2608.7, 1263.2, 2619.2, 1272.3] },
  FR: { at: [2575.2, 1169.1], box: [2546.8, 1143.1, 2595.5, 1206.2] },
  GE: { at: [2498.4, 1116.6], box: [2485.4, 1109.6, 2513, 1135.6] },
  GL: { at: [2726, 1202.1], box: [2709.3, 1183.9, 2738.1, 1226] },
  GR: { at: [2775.5, 1173.7], box: [2692.8, 1114.6, 2833.9, 1214.8] },
  JU: { at: [2579.3, 1246.2], box: [2554.7, 1222.3, 2609.1, 1261.6] },
  LU: { at: [2650.2, 1216.4], box: [2630.1, 1180.6, 2681.8, 1237.7] },
  NE: { at: [2553.3, 1206], box: [2523.4, 1188.8, 2573.3, 1224] },
  NW: { at: [2674.2, 1199.8], box: [2659.3, 1180.5, 2686.4, 1208.1] },
  OW: { at: [2658.9, 1189], box: [2646, 1178.3, 2681.5, 1203.6] },
  SG: { at: [2744.6, 1221.3], box: [2702.7, 1193.3, 2768.8, 1268.6] },
  SH: { at: [2684.2, 1286.5], box: [2672.5, 1267.4, 2708, 1295.9] },
  SO: { at: [2606.4, 1231.1], box: [2592.6, 1213.7, 2644.8, 1261.3] },
  SZ: { at: [2700, 1210.3], box: [2672.2, 1193.7, 2718.7, 1231.1] },
  TG: { at: [2720.8, 1272.1], box: [2692.3, 1248.3, 2755.7, 1283.5] },
  TI: { at: [2702.4, 1134.8], box: [2672.5, 1075.3, 2732.9, 1165.7] },
  UR: { at: [2692.8, 1186], box: [2673.3, 1153.5, 2715.8, 1205.3] },
  VD: { at: [2532.7, 1163.5], box: [2494.3, 1115.1, 2585.5, 1204.1] },
  VS: { at: [2623.3, 1115.7], box: [2548.6, 1078.6, 2679.8, 1167.4] },
  ZG: { at: [2683.9, 1223.8], box: [2672.4, 1215.1, 2695.8, 1233.5] },
  ZH: { at: [2693.1, 1249.6], box: [2669.2, 1223.9, 2716.9, 1283.3] },
}

export const cantonAt = (canton: string): LonLat | null => (AREAS[canton] ? toWgs84([AREAS[canton].at[0] * 1000, AREAS[canton].at[1] * 1000]) : null)

export function cantonBox(canton: string): BBox | null {
  const area = AREAS[canton]
  if (!area) return null
  const [w, s, e, n] = area.box.map((v) => v * 1000)
  const [sw, ne] = [toWgs84([w, s]), toWgs84([e, n])]
  return [sw[0], sw[1], ne[0], ne[1]]
}

/** How many hikes start in each canton; those abroad in none */
export function cantonCounts(stages: Pick<StageSummary, 'canton'>[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const { canton } of stages) if (canton) counts.set(canton, (counts.get(canton) ?? 0) + 1)
  return counts
}

export type Circle = { x: number; y: number; r: number }

/** Circles pushed apart, each as little as it takes, so that the small cantons' stay in sight beside the big ones' */
export function pushApart<T extends Circle>(circles: T[], gap = 2): T[] {
  const out = circles.map((c) => ({ ...c }))
  for (let round = 0; round < 80; round++) {
    let moved = false
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const [a, b] = [out[i], out[j]]
        const [dx, dy] = [b.x - a.x, b.y - a.y]
        const d = Math.hypot(dx, dy)
        const over = a.r + b.r + gap - d
        if (over <= 0.1) continue
        moved = true
        const [ux, uy] = d ? [dx / d, dy / d] : [1, 0]
        a.x -= (ux * over) / 2
        a.y -= (uy * over) / 2
        b.x += (ux * over) / 2
        b.y += (uy * over) / 2
      }
    }
    if (!moved) break
  }
  return out
}
