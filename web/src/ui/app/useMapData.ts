// The data of the map's layers, each loaded once its layer is first on (or its activity has it)
import { useEffect, useState } from 'react'
import { fetchStops, type StopRow } from '../../data_providers/bav/api'
import { fetchFreshSnow, fetchSnow, fetchWebcams, type SnowCollection } from '../../data_providers/meteoswiss/api'
import { fetchXcCentres, type XcCentre } from '../../data_providers/myswitzerland/api'
import { fetchPlaces, fetchSacHuts, fetchSports, type HutCollection, type PlaceCollection, type PlaceKind, type SportCollection, type SportKind } from '../../data_providers/openstreetmap/api'
import { fetchCarSharing, type CarSharingCollection } from '../../data_providers/sharedmobility/api'
import { fetchWinterNumbers } from '../../data_providers/swissmobility/api'
import { fetchLifts, type LiftCollection } from '../../data_providers/swisstopo/api'
import { fetchCrawledWebcams } from '../../data_providers/webcams/api'
import { PLACES } from '../../layers/places'
import { SPORT_LINES } from '../../layers/sports'
import { mergeWebcams, type WebcamMapCollection } from '../../layers/webcams'
import { isOn, type Activity } from '../activities/activities'

export function useMapData(activity: Activity, overlays: string[]) {
  const [lifts, setLifts] = useState<LiftCollection | null>(null)
  const [stops, setStops] = useState<StopRow[] | null | undefined>(undefined) // null: not in the bundle
  const [carSharing, setCarSharing] = useState<CarSharingCollection | null>(null)
  const [webcams, setWebcams] = useState<WebcamMapCollection | null>(null) // MeteoSwiss's and the crawl's
  const [snow, setSnow] = useState<SnowCollection | null>(null)
  const [freshSnow, setFreshSnow] = useState<SnowCollection | null>(null)
  const [huts, setHuts] = useState<HutCollection | null>(null)
  const [centres, setCentres] = useState<XcCentre[] | null>(null) // the cross-country centres, once their layer is on
  const [places, setPlaces] = useState<Partial<Record<PlaceKind, PlaceCollection>>>({})
  const [sports, setSports] = useState<Partial<Record<SportKind, SportCollection>>>({})
  const [winterNumbers, setWinterNumbers] = useState<Record<string, string> | null>(null) // for the route numbers on the map
  const showSnow = overlays.includes('snow')
  const showLifts = overlays.includes('lifts')
  const showStops = overlays.includes('stops')
  const showCarSharing = overlays.includes('carsharing')
  const showWebcams = overlays.includes('webcams')
  const showFreshSnow = overlays.includes('freshsnow')
  const showHuts = overlays.includes('huts')
  // Lifts too
  useEffect(() => {
    if (!showLifts || lifts) return
    const controller = new AbortController()
    fetchLifts(controller.signal)
      .then(setLifts)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showLifts, lifts])

  // The public transport stops, once their layer is first on
  useEffect(() => {
    if (!showStops || stops !== undefined) return
    let live = true
    fetchStops()
      .then((rows) => live && setStops(rows))
      .catch(() => {}) // a network error: tried again when the layer is next switched on
    return () => {
      live = false
    }
  }, [showStops, stops])

  // The car sharing stations
  useEffect(() => {
    if (!showCarSharing || carSharing) return
    const controller = new AbortController()
    fetchCarSharing(controller.signal)
      .then(setCarSharing)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showCarSharing, carSharing])

  // The webcams: MeteoSwiss's weather cameras and the crawl's, as one layer (either alone if the other fails)
  useEffect(() => {
    if (!showWebcams || webcams) return
    const controller = new AbortController()
    Promise.allSettled([fetchWebcams(controller.signal), fetchCrawledWebcams()]).then(([meteo, crawled]) => {
      if (controller.signal.aborted) return
      const ok = <T,>(r: PromiseSettledResult<T>) => (r.status === 'fulfilled' ? r.value : null)
      if (meteo.status === 'fulfilled' || crawled.status === 'fulfilled') setWebcams(mergeWebcams(ok(meteo), ok(crawled)))
    })
    return () => controller.abort()
  }, [showWebcams, webcams])

  // Snow depth at the stations
  useEffect(() => {
    if (!showSnow || snow) return
    const controller = new AbortController()
    fetchSnow(controller.signal)
      .then(setSnow)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showSnow, snow])
  // Fresh snow at the stations
  useEffect(() => {
    if (!showFreshSnow || freshSnow) return
    const controller = new AbortController()
    fetchFreshSnow(controller.signal)
      .then(setFreshSnow)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showFreshSnow, freshSnow])
  // The cross-country centres
  const showCentres = overlays.includes('centres')
  useEffect(() => {
    if (showCentres && !centres) fetchXcCentres().then((c) => c && setCentres(c))
  }, [showCentres, centres])
  // The SAC huts
  useEffect(() => {
    if (!showHuts || huts) return
    const controller = new AbortController()
    fetchSacHuts(controller.signal)
      .then(setHuts)
      .catch(() => {}) // the layer just stays empty (the bundle may not have them yet)
    return () => controller.abort()
  }, [showHuts, huts])

  // The places along the way, each kind once it's first switched on
  const placesWanted = PLACES.filter((p) => overlays.includes(p.id) && !places[p.id]).map((p) => p.id).join(',')
  useEffect(() => {
    if (!placesWanted) return
    const controller = new AbortController()
    for (const kind of placesWanted.split(',') as PlaceKind[]) {
      fetchPlaces(kind, controller.signal)
        .then((found) => setPlaces((loaded) => ({ ...loaded, [kind]: found })))
        .catch(() => {}) // the layer just stays empty (the bundle may not have it yet)
    }
    return () => controller.abort()
  }, [placesWanted])

  // The winter trails' numbers, for their labels on the map, once an activity has them
  const winterTrails = isOn(activity, 'snowshoe') || isOn(activity, 'winter')
  useEffect(() => {
    if (!winterTrails || winterNumbers) return
    const controller = new AbortController()
    fetchWinterNumbers(controller.signal)
      .then(setWinterNumbers)
      .catch(() => {}) // the winter trails just show no number
    return () => controller.abort()
  }, [winterTrails, winterNumbers])

  // The ski trails and sledge runs, likewise
  const sportsWanted = SPORT_LINES.filter((s) => overlays.includes(s.id) && !sports[s.id]).map((s) => s.id).join(',')
  useEffect(() => {
    if (!sportsWanted) return
    const controller = new AbortController()
    for (const kind of sportsWanted.split(',') as SportKind[]) {
      fetchSports(kind, controller.signal)
        .then((found) => setSports((loaded) => ({ ...loaded, [kind]: found })))
        .catch(() => {}) // the layer just stays empty (the bundle may not have it yet)
    }
    return () => controller.abort()
  }, [sportsWanted])

  return { lifts, stops, carSharing, webcams, snow, freshSnow, huts, centres, places, sports, winterNumbers }
}
