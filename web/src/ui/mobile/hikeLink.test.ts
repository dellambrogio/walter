import { expect, test } from 'vitest'
import { hikeLink } from './hikeLink'

const hash = (link: string) => new URL(link).hash
const here = 'http://localhost:5180/#stage=1.01&q=lake&wxd=2027-01-05'

test('only the hike: not the filters or the day the page is on', () => {
  expect(hash(hikeLink({ id: '5.05' }, here))).toBe('#stage=5.05')
})
test('the way round it is, and its planned day', () => {
  expect(hash(hikeLink({ id: '5.05', swapped: true }, here, '2027-01-01'))).toBe('#stage=5.05&rev=1&wxd=2027-01-01')
})
