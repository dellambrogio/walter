// What comes out of sharedmobility.ch: the Mobility car sharing stations

export type CarSharingProperties = {
  id: string // e.g. "mobility:69910"
  name: string // e.g. "Aarau Aarenau"
}

/** One Mobility station, where its cars are picked up and returned */
export type CarSharingFeature = {
  type: 'Feature'
  geometry: { type: 'Point'; coordinates: [lon: number, lat: number] }
  properties: CarSharingProperties
}

export type CarSharingCollection = { type: 'FeatureCollection'; features: CarSharingFeature[] }
