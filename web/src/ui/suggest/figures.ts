// A hike's, ride's or ski trail's figures, each with its word: on the suggested cards and in the list of Hikes

import { formatHours } from '../shared/format'
import type { Outing } from './outing'

export type Fact = [what: string, value: string]

/** A number never parted from its unit at a line's end */
export const whole = (text: string) => text.replaceAll(' ', '\u00a0')
export const metres = (m: number) => `${m.toLocaleString('de-CH')} m`

/** Its time, length, climb and descent */
export const allFigures = (s: Outing): Fact[] => [
  ['time', formatHours(s.time_h)],
  ['long', `${s.km} km`],
  ...(s.sport && !s.ascent ? [] : [['up', metres(s.ascent)] as Fact]),
  ...(s.sport && !s.descent ? [] : [['down', metres(s.descent)] as Fact]),
]
