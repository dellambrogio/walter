// What comes out of schweizmobil.ch's API: a winter trail's status today

/** open, closed, or no information from the resort today; null: the trail has no live snow report at all */
export type TrailStatus = 'open' | 'closed' | 'noinfo' | null

export type WinterStatus = {
  status: TrailStatus
  /** The resort's snow report on MySwitzerland (snow.myswitzerland.com), when the resort reports this season; else null */
  report: string | null
}

/** The trail kinds the API knows (its route_type): snowshoe and winter hiking trails, cross-country routes (also
 *  sledging) */
export type WinterLand = 'snowshoe' | 'winterhiking' | 'crosscountry'
