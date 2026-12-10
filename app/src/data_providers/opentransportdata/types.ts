// What comes out of Open Journey Planner: the line of a public transport trip

/**
 * One leg's line: a vehicle (`pt`: OJP's mode, e.g. "rail", "bus"; `to`: where to get off) or a walk.
 * `stay`: the vehicle runs on as the next leg (under another line number), so there is no change after it.
 */
export type TrackLeg = { kind: 'pt' | 'walk'; mode: string | null; line: string | null; to: string | null; coordinates: [number, number][]; stay?: boolean }

/**
 * The legs' lines, and a point (`kind` "change") where one vehicle is left for another, named by `to`.
 * `way` tells the trip there from the one back once both are drawn.
 */
export type TrackProps = Omit<TrackLeg, 'coordinates' | 'kind' | 'stay'> & { kind: TrackLeg['kind'] | 'change'; way?: 'out' | 'back'; lift?: boolean } // lift: a lift outside the timetable, between the stop and the trail
export type TripTrack = GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.Point, TrackProps>
