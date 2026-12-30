import { describe, expect, it } from 'vitest'
import { unavailableLayers } from './forecastDays'

const days = ['1969-07-20', '1969-07-21']

describe('unavailableLayers', () => {
  it('leaves out the layers that have the day', () => {
    expect(unavailableLayers({ fog: days, wind: ['1969-07-20'] }, '1969-07-21')).toEqual({ wind: 'Until Sun 20 Jul' })
  })

  it('says why when the day is before the forecast, or there is none', () => {
    expect(unavailableLayers({ fog: days, wind: [], clouds: null }, '1969-07-19')).toEqual({
      fog: 'No forecast for this day', wind: 'No forecast', clouds: 'No forecast',
    })
  })

  it('does not grey out a layer whose forecast is still loading', () => {
    expect(unavailableLayers({ fog: undefined }, '1969-07-25')).toEqual({})
  })
})
