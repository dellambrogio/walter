// Fog tiles in a Web Worker (fogTile.ts), so the map stays smooth while they're made

import type { FogGrid } from '../data_providers/meteoswiss/types'
import { FOG_TILE_SIZE, fogTile, pixelsOf, terrarium, type FogTiles } from './fogTile'
import { toneById } from './fogTones'
import type { Response } from './workerPool'

/** `ground`: the terrain tile there; `file`: the grid's hour */
export type Request = { file: string; grid: FogGrid; ground: Blob; z: number; x: number; y: number; tiles: FogTiles; tone: string }

// The hour's grid, the same object for all its tiles: what fogNear works out once per grid is kept with it
let last: { file: string; grid: FogGrid } | null = null

self.onmessage = async ({ data: { id, file, grid, ground, z, x, y, tiles, tone } }: MessageEvent<Request & { id: number }>) => {
  try {
    if (last?.file !== file) last = { file, grid }
    const kept = last.grid
    const pixels = fogTile(terrarium(await pixelsOf(ground)), z, x, y, kept, tiles, toneById(tone))
    const canvas = new OffscreenCanvas(FOG_TILE_SIZE, FOG_TILE_SIZE)
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, FOG_TILE_SIZE), 0, 0)
    const png = await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
    self.postMessage({ id, png } satisfies Response, { transfer: [png] })
  } catch (e) {
    self.postMessage({ id, error: (e as Error).message } satisfies Response)
  }
}
