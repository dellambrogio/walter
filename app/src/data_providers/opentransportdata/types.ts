// What comes out of Open Journey Planner: the line of a public transport trip

/** One leg's line: a vehicle (`pt`: OJP's mode, e.g. "rail", "bus"; `to`: where to get off) or a walk */
export type TrackLeg = { kind: 'pt' | 'walk'; mode: string | null; line: string | null; to: string | null; coordinates: [number, number][] }

/**
 * The legs' lines, and a point (`kind` "change") where one vehicle is left for another, named by `to`.
 * `way` tells the trip there from the one back once both are drawn.
 */
export type TrackProps = Omit<TrackLeg, 'coordinates' | 'kind'> & { kind: TrackLeg['kind'] | 'change'; way?: 'out' | 'back' }
export type TripTrack = GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.Point, TrackProps>
