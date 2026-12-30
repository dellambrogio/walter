// Sunlight tiles in a Web Worker (sunTile.ts), so the map stays smooth while they're made

import type { CloudsGrid, FogGrid } from '../data_providers/meteoswiss/types'
import { pixelsOf, terrarium } from './fogTile'
import { SUN_TILE_SIZE, sunTile } from './sunTile'
import { pngOf, type Response } from './workerPool'

/** `ground`: the terrain tile there; `key`: the hour the grids are of */
export type Request = { key: string; clouds: Pick<CloudsGrid, 'box' | 'low' | 'mid' | 'high'>; fog: FogGrid | null; ground: Blob; z: number; x: number; y: number }

// The hour's fog grid, the same object for all its tiles: what fogNear works out once per grid is kept with it
let last: { key: string; fog: FogGrid | null } | null = null

self.onmessage = async ({ data: { id, key, clouds, fog, ground, z, x, y } }: MessageEvent<Request & { id: number }>) => {
  try {
    if (last?.key !== key) last = { key, fog }
    const kept = last.fog
    const png = await pngOf(sunTile(terrarium(await pixelsOf(ground)), z, x, y, clouds, kept), SUN_TILE_SIZE)
    self.postMessage({ id, png } satisfies Response, { transfer: [png] })
  } catch (e) {
    self.postMessage({ id, error: (e as Error).message } satisfies Response)
  }
}
