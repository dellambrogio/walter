// The avalanche danger on a hike's way, for the warning at the top of its panel (dayCheck.ts): the SLF's bulletin in the
// regions it goes through, at the heights it has there. The bulletin is for a region's open terrain, not for one trail.

import { useEffect, useMemo, useState } from 'react'
import { fetchBulletin, LEVELS, region, SUBDIVISION, type BulletinFeature, type DangerLevel } from '../../data_providers/slf/api'
import type { DayReason } from './dayCheck'

type Point = [number, number]
type Problem = NonNullable<BulletinFeature['properties']['avalancheProblems']>[number]

/** From here on the hike is warned of; from 4 it's advised against */
const CAUTION = 3
const BAD = 4
const ABOVE_M = 300 // avalanches come down: the slopes this far over the way count too

export type Danger = { level: DangerLevel; label: string; region: string; where: string; when: string; problems: string[] }

function inRing([x, y]: Point, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** A region's west, south, east, north: most points are far from most regions */
const boxes = new WeakMap<BulletinFeature, [number, number, number, number]>()
function boxOf(f: BulletinFeature): [number, number, number, number] {
  let box = boxes.get(f)
  if (!box) {
    box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [outer] of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
      for (const [x, y] of outer) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]
    }
    boxes.set(f, box)
  }
  return box
}

const inBox = ([x, y]: Point, [west, south, east, north]: [number, number, number, number]) => x >= west && x <= east && y >= south && y <= north

const inShape = (p: Point, { geometry: g }: BulletinFeature) =>
  (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(([outer, ...holes]) => inRing(p, outer) && !holes.some((h) => inRing(p, h)))

const inRegion = (p: Point, f: BulletinFeature) => inBox(p, boxOf(f)) && inShape(p, f)

/** Each point's height: the profile is at even steps along the line */
export function heights(line: Point[], elevations: number[]): number[] {
  const narrow = Math.cos(((line[0]?.[1] ?? 0) * Math.PI) / 180)
  const at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot((line[i][0] - line[i - 1][0]) * narrow, line[i][1] - line[i - 1][1]))
  const all = at[at.length - 1] || 1
  return at.map((d) => elevations[Math.round((d / all) * (elevations.length - 1))])
}

/** Whether the bulletin is about the day: its noon, in UTC (an hour or two after the Swiss one) */
export function covers(f: BulletinFeature, day: string): boolean {
  const { validTime } = f.properties
  const noon = Date.parse(`${day}T12:00:00Z`)
  return !!validTime && Date.parse(validTime.startTime) <= noon && noon < Date.parse(validTime.endTime)
}

const metres = (bound?: string) => (bound && /^\d+$/.test(bound) ? Number(bound) : null) // "treeline": not known, so it counts

function reaches({ elevation: e }: Problem, low: number, top: number): boolean {
  const [from, to] = [metres(e?.lowerBound), metres(e?.upperBound)]
  return (from === null || top + ABOVE_M >= from) && (to === null || low <= to)
}

/** The highest danger on the way that day, from level 3 on; null: none, or the bulletin isn't about the day */
export function dangerOnWay(bulletin: BulletinFeature[], line: Point[], elevations: number[], day: string): Danger | null {
  if (line.length < 2 || !elevations.length) return null
  const hs = heights(line, elevations)
  return dangerAt(bulletin, line.map((at, i) => ({ at, low: hs[i], top: hs[i] })), day)
}

/** The same for points with the lowest and highest height around each: a rough line (the list's sort) */
export function dangerAt(bulletin: BulletinFeature[], way: { at: Point; low: number; top: number }[], day: string): Danger | null {
  let worst: Danger | null = null
  for (const f of bulletin) {
    if (!covers(f, day)) continue
    const there = way.filter(({ at }) => inRegion(at, f))
    if (!there.length) continue
    const low = Math.min(...there.map((p) => p.low))
    const top = Math.max(...there.map((p) => p.top))
    const { name, level, label, problems } = region(f)
    const found = (d: Omit<Danger, 'region' | 'problems'>) => {
      if (d.level >= CAUTION && d.level > (worst?.level ?? 0)) worst = { ...d, region: name, problems }
    }
    const rated = (f.properties.avalancheProblems ?? []).filter((p) => p.dangerRatingValue && LEVELS[p.dangerRatingValue])
    // Without its problems' own levels, or at the highest, the region's holds everywhere
    if (!rated.length || level === 5) found({ level, label, where: '', when: '' })
    else {
      for (const p of rated.filter((p) => reaches(p, low, top))) {
        const own = LEVELS[p.dangerRatingValue!]
        const [from, to] = [metres(p.elevation?.lowerBound), metres(p.elevation?.upperBound)]
        found({
          level: own,
          label: `${own}${SUBDIVISION[p.customData?.CH?.subdivision ?? ''] ?? ''}`,
          where: from !== null ? `above ${from.toLocaleString('de-CH')} m` : to !== null ? `below ${to.toLocaleString('de-CH')} m` : '',
          when: p.validTimePeriod === 'earlier' ? 'in the morning' : p.validTimePeriod === 'later' ? 'in the afternoon' : '',
        })
      }
    }
  }
  return worst
}

/** Whether a bulletin about the day rates a region on the way: without one, no danger found means nothing */
export function ratedOnWay(bulletin: BulletinFeature[], line: Point[], day: string): boolean {
  return bulletin.some((f) => covers(f, day) && region(f).level > 0 && line.some((p) => inRegion(p, f)))
}

const NAMES: Record<number, string> = { 3: 'considerable', 4: 'high', 5: 'very high' }

export function avalancheReason(d: Danger): DayReason {
  const at = [d.where, d.when].filter(Boolean).join(', ')
  return { bad: d.level >= BAD, text: `Avalanche danger ${d.label} (${NAMES[d.level]}) in ${d.region}${at ? `, ${at}` : ''}`, short: `avalanche danger ${d.label}`, avalanche: d }
}

const ASK_AGAIN_MS = 3600_000
let asked: { at: number; answer: Promise<BulletinFeature[]> } | null = null

/** The bulletin, asked again after an hour, or when it failed */
export function bulletin(): Promise<BulletinFeature[]> {
  if (!asked || Date.now() - asked.at > ASK_AGAIN_MS) {
    const mine = { at: Date.now(), answer: fetchBulletin() }
    asked = mine
    mine.answer.catch(() => {
      if (asked === mine) asked = null
    })
  }
  return asked.answer
}

/** 'low': none from level 3 on; 'unrated': no bulletin for the day or the place; 'off': none at all, as in summer;
 *  'failed': the bulletin can't be reached */
export type DangerAnswer = Danger | 'low' | 'unrated' | 'off' | 'failed'

/** The danger on the way that day; null while it's asked */
export function useDangerOnWay(line: Point[] | null, elevations: number[] | null, day: string): DangerAnswer | null {
  const [regions, setRegions] = useState<BulletinFeature[] | 'failed' | null>(null)
  const wanted = !!line && line.length > 1
  useEffect(() => {
    if (!wanted) return
    let gone = false
    const set = (r: BulletinFeature[] | 'failed') => !gone && setRegions(r)
    bulletin().then(set, () => set('failed'))
    return () => {
      gone = true
    }
  }, [wanted, line, day])
  return useMemo(() => {
    if (!wanted || !line || !regions) return null
    if (regions === 'failed') return 'failed'
    if (!regions.length) return 'off'
    if (!elevations?.length || !ratedOnWay(regions, line, day)) return 'unrated'
    return dangerOnWay(regions, line, elevations, day) ?? 'low'
  }, [wanted, line, elevations, regions, day])
}
