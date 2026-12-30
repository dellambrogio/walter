/// <reference types="node" />
// The browser router against what pgRouting answered for the same waypoints (pgrouting-samples.json, saved
// from the former API on the same trail data), on the real trail tiles of the local bundle (the trails alone, no
// streets: pgRouting had only the hiking network).
// Runs when the bundle exists (`just export-static`); skipped otherwise, e.g. in CI.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import type { LonLat } from '../geo'
import { Router } from './route'
import samples from './pgrouting-samples.json'

const DIR = new URL('../../../../../data/processed/static/trails/', import.meta.url)

type Sample = {
  name: string
  waypoints: LonLat[]
  expected?: { km: number; ascent: number; descent: number; time_h: number; waypoints: LonLat[] }
  error?: string
}

describe.skipIf(!existsSync(new URL('index.json', DIR)))('router vs pgRouting', () => {
  const router = new Router({
    index: async () => JSON.parse(await readFile(new URL('index.json', DIR), 'utf8')),
    tile: async (cx, cy) => {
      const b = await readFile(new URL(`${cx}_${cy}.bin.gz`, DIR))
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
    },
  })

  for (const sample of samples as Sample[]) {
    it(sample.name, async () => {
      if (sample.error) {
        await expect(router.route(sample.waypoints)).rejects.toThrow(sample.error.replace('a hiking trail', 'a path')) // the streets count now
        return
      }
      // From the junctions pgRouting snapped to: the browser snaps onto the nearest point of a trail instead, so
      // from the clicked points it may start part-way along an edge
      const expected = sample.expected!
      const got = await router.route(expected.waypoints)
      expect(Math.abs(got.km - expected.km) / expected.km).toBeLessThanOrEqual(0.01)
      expect(Math.abs(got.ascent - expected.ascent)).toBeLessThanOrEqual(Math.max(2, expected.ascent * 0.02))
      expect(Math.abs(got.descent - expected.descent)).toBeLessThanOrEqual(Math.max(2, expected.descent * 0.02))
      expect(got.waypoints).toHaveLength(expected.waypoints.length)
      got.waypoints.forEach((p, j) => {
        expect(Math.abs(p[0] - expected.waypoints[j][0])).toBeLessThan(0.00003) // ~2 m: approximate LV95 formulas
        expect(Math.abs(p[1] - expected.waypoints[j][1])).toBeLessThan(0.00003)
      })
    })
  }
})
