import { describe, expect, it } from 'vitest'
import { formatBytes, sizeOf, webStorageEntries } from './inspect'

const fakeStorage = (data: Record<string, string>): Storage => {
  const keys = Object.keys(data)
  return {
    get length() {
      return keys.length
    },
    key: (i: number) => keys[i] ?? null,
    getItem: (k: string) => data[k] ?? null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
  }
}

describe('stored data', () => {
  it("leaves out other apps' keys", () => {
    const entries = webStorageEntries(fakeStorage({ 'walter.lunch': '45', 'other:settings': '{}', walterish: 'x' }))
    expect(entries.map((e) => e.key)).toEqual(['walter.lunch'])
  })

  it('lists the localStorage keys sorted, JSON objects indented, plain values as they are', () => {
    const entries = webStorageEntries(fakeStorage({ 'walter.lunch': '45', 'walter.favourites': '["1.02"]', 'walter.mode': 'hiking' }))
    expect(entries.map((e) => e.key)).toEqual(['walter.favourites', 'walter.lunch', 'walter.mode'])
    expect(entries[0].value).toBe('[\n  "1.02"\n]')
    expect(entries[1].value).toBe('45')
    expect(entries[2].value).toBe('hiking')
    expect(entries[2].bytes).toBe('walter.mode'.length + 'hiking'.length)
  })

  it('counts a blob by its size, inside an object too', () => {
    const blob = new Blob(['x'.repeat(1000)])
    expect(sizeOf(blob)).toBe(1000)
    expect(sizeOf({ photo: blob })).toBe(1000 + '{"photo":null}'.length)
    expect(sizeOf({ a: 1 })).toBe('{"a":1}'.length)
  })

  it('formats sizes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})
