import { describe, expect, it } from 'vitest'
import { loads, track } from './loading'

const tick = () => new Promise((r) => setTimeout(r))

describe('track', () => {
  it('lists the work while it runs and drops it when it settles, resolved or not', async () => {
    let finish!: () => void
    let fail!: (e: Error) => void
    const a = track('Weather forecast', new Promise<void>((r) => (finish = r)))
    const b = track('Photos', new Promise<void>((_, no) => (fail = no)))
    await tick()
    expect(loads()).toEqual(['Weather forecast', 'Photos'])
    finish()
    await a
    await tick()
    expect(loads()).toEqual(['Photos'])
    fail(new Error('offline'))
    await expect(b).rejects.toThrow('offline') // the caller still sees the failure
    await tick()
    expect(loads()).toEqual([])
  })
})
