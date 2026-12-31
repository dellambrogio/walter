import { afterEach, expect, it, vi } from 'vitest'
import { findPlacePhotos } from './photos'

afterEach(() => vi.unstubAllGlobals())
const answers = (body: unknown) => vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body)))

it('fails when Commons is too busy, rather than finding no photos (which was kept for a month)', async () => {
  answers({ error: { code: 'ratelimited' } })
  await expect(findPlacePhotos([7.89, 46.11])).rejects.toThrow('ratelimited')
})

it('finds none where there are none', async () => {
  answers({ batchcomplete: true })
  expect(await findPlacePhotos([7.89, 46.11])).toEqual([])
})
