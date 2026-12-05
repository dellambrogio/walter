import { expect, it } from 'vitest'
import { parse } from './favourites'

it('reads the stored ids: strings, each once; nothing from anything else', () => {
  expect(parse('["38.16","1.02","38.16"]')).toEqual(['38.16', '1.02'])
  expect(parse('["1.02", 7, null, ""]')).toEqual(['1.02'])
  expect(parse(null)).toEqual([])
  expect(parse('{"a":1}')).toEqual([])
  expect(parse('not json')).toEqual([])
})
