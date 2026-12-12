import { describe, expect, it } from 'vitest'
import { STOP_SYMBOLS, stopFeatures, stopModes } from './stops'

describe('stops', () => {
  it('shows each stop with its main mode’s symbol, stations and lifts as major', () => {
    const found = stopFeatures([
      [7.44, 46.95, 'Bern', 'train,bus'],
      [7.45, 46.95, 'Zytglogge', 'tram,bus'],
      [8.0, 46.6, 'Männlichen', 'cablecar'],
      [8.1, 46.7, 'Bönigen', 'boat'],
      [8.2, 46.8, 'Unknown', 'hovercraft'],
    ]).features.map((f) => f.properties)
    expect(found).toEqual([
      { name: 'Bern', modes: 'train,bus', symbol: 'train', major: true },
      { name: 'Zytglogge', modes: 'tram,bus', symbol: 'tram', major: false },
      { name: 'Männlichen', modes: 'cablecar', symbol: 'cablecar', major: true },
      { name: 'Bönigen', modes: 'boat', symbol: 'boat', major: true },
    ])
  })

  it('names what serves a stop', () => {
    expect(stopModes('rack,cablecar,chairlift')).toBe('Rack railway · Cable car · Chairlift')
  })

  it('has a symbol for every mode, once', () => {
    const modes = STOP_SYMBOLS.flatMap((s) => s.modes)
    expect(new Set(modes).size).toBe(modes.length)
    expect(modes.sort()).toEqual(['boat', 'bus', 'cablecar', 'chairlift', 'elevator', 'funicular', 'metro', 'rack', 'train', 'tram'])
  })
})
