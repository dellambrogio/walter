import { describe, expect, it } from 'vitest'
import { parseStatus } from './api'

const LINK = 'https://snow.myswitzerland.com/detail?id=CBDCCEC1'

describe('winter trail status', () => {
  it('reads open, closed and no info, with the snow report while the resort reports', () => {
    expect(parseStatus({ status: { content: 'OPEN' }, isStationActive: { content: 1 }, link: { content: LINK } })).toEqual({ status: 'open', report: LINK })
    expect(parseStatus({ status: { content: 'CLOSED' }, isStationActive: { content: 1 }, link: { content: LINK } })).toEqual({ status: 'closed', report: LINK })
    expect(parseStatus({ status: { content: 'NOINFO' }, isStationActive: { content: 0 }, link: { content: LINK } })).toEqual({ status: 'noinfo', report: null })
  })

  it('has no status for a trail without a live report, or an error', () => {
    expect(parseStatus({ status: { content: null }, isStationActive: { content: null }, link: { content: null } })).toEqual({ status: null, report: null })
    expect(parseStatus({ error: true, message: 'Failed to fetch data from WISPO API. Status code: 404', status: 404 })).toEqual({ status: null, report: null })
  })

  it('reads the first route of a list', () => {
    expect(parseStatus({ routes: { routesArray: [{ status: { content: 'OPEN' }, isStationActive: { content: 1 }, link: { content: LINK } }] } })).toEqual({ status: 'open', report: LINK })
  })
})
