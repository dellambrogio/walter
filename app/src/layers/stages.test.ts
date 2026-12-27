import { createExpression } from '@maplibre/maplibre-gl-style-spec'
import { expect, test } from 'vitest'
import { outlined } from './stages'

const winter = { 'winter-trail': '12' }
function shows(zoom: number, properties: Record<string, string>) {
  const made = createExpression(outlined(['in', ['get', 'id'], ['literal', ['a']]], winter), 'filter')
  if (made.result === 'error') throw new Error(made.value.map((e) => e.message).join())
  return made.value.evaluate({ zoom }, { type: 'LineString', properties })
}

test('a favourite is outlined from afar, and close up only without a number to put its star on', () => {
  const summer = { id: 'a', level: 'regional', route_nr: '38' }
  expect([9, 10, 14].map((z) => shows(z, summer))).toEqual([true, false, false])
  expect(shows(14, { id: 'a', level: 'winter', route_nr: 'winter-trail' })).toBe(false)
  expect(shows(14, { id: 'a', level: 'snowshoe', route_nr: 'cantonal' })).toBe(true)
})

test('a stage that is no favourite never is', () => {
  expect([8, 14].map((z) => shows(z, { id: 'b', level: 'regional', route_nr: '38' }))).toEqual([false, false])
})
