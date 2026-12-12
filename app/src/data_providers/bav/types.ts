// The public transport stops of the Federal Office of Transport (FOT), as they come in the static bundle

/** A means of transport that serves a stop */
export type StopMode =
  | 'train' | 'rack' | 'funicular' | 'cablecar' | 'chairlift' | 'boat' | 'metro' | 'tram' | 'bus' | 'elevator'

/** One stop: [lon, lat, name, modes], modes comma-separated, the main one first ("tram,bus"). The rows come
 *  with the main modes first: trains, then the lifts and boats, then trams and buses. */
export type StopRow = [lon: number, lat: number, name: string, modes: string]
