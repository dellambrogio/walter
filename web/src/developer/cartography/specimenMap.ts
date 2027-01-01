// The map #cartography's samples are cut from: one flat map off the screen (a browser allows only a few WebGL maps), with the
// app's own layers on it, added by the functions MapView calls. Only the data differs: the sources that are vector
// tiles in the app are GeoJSON here, so that each can hold the samples (samples.ts), laid out in a grid of cells.

import * as maplibregl from 'maplibre-gl'
import { BASE_MAPS, SWISS_BOUNDS } from '../../basemap/basemaps'
import { addAvalanches, ensureAvalanches } from '../../layers/avalanches'
import { addCarSharing } from '../../layers/carSharing'
import { addCentres } from '../../layers/centres'
import { EMPTY, setData, show, type LayerContext } from '../../layers/common'
import { addFreshSnow } from '../../layers/freshSnow'
import { addLifts } from '../../layers/lifts'
import { addMyHikes } from '../../layers/myHikes'
import { addPlaces } from '../../layers/places'
import { addPlanned } from '../../layers/plannedLine'
import { addSacHuts } from '../../layers/sacHuts'
import { addSnow } from '../../layers/snow'
import { addSports, setFavouriteRides } from '../../layers/sports'
import { addStages, filterStages, selectStage, setWinterNumbers } from '../../layers/stages'
import { addStops } from '../../layers/stops'
import { addTrails, showTrails } from '../../layers/trailLines'
import { addTrip } from '../../layers/trip'
import { addWeather } from '../../layers/weather'
import { addWebcams } from '../../layers/webcams'
import { addWind } from '../../layers/wind'
import { addLayer } from '../../ui/map/layerOrder'
import { CELL, SAMPLES, STAGE, WINTER_NUMBERS, ZOOMS } from './samples'

const COLUMNS = 6
const TILE = 512 // px: a tile of the samples. Three columns and eight rows fill one, so that no sample is cut in two by
// a tile's edge (a line cut there loses its number)
const CENTRE: [number, number] = [7.9, 46.6] // the Bernese Oberland, for the base maps under the samples
const GLYPHS = 'https://vectortiles.geo.admin.ch/fonts/{fontstack}/{range}.pbf' // the light map's own (its style.json)
const none = () => {}

/** Where a sample's cell is on the sheet, px */
export const cellAt = (i: number) => {
  const column = i % COLUMNS
  return { x: Math.floor(column / 3) * TILE + (column % 3) * CELL.w, y: Math.floor(i / COLUMNS) * CELL.h }
}
const SHEET = { w: (COLUMNS / 3) * TILE, h: Math.ceil(SAMPLES.length / COLUMNS) * CELL.h }

/** The middle of the sheet at a zoom, its top left corner on a tile's */
function middle(zoom: number): maplibregl.LngLat {
  const world = TILE * 2 ** zoom
  const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(CENTRE)
  const corner = (at: number) => Math.floor((at * world) / TILE) * TILE
  return new maplibregl.MercatorCoordinate((corner(x) + SHEET.w / 2) / world, (corner(y) + SHEET.h / 2) / world).toLngLat()
}

/** The samples drawn at a zoom, all of them on one canvas, `ratio` px a CSS px */
export type Sheet = { canvas: HTMLCanvasElement; ratio: number }

/** GeoJSON in place of the vector tiles, and so no source layer */
function takeSamples(map: maplibregl.Map) {
  const addSource = map.addSource.bind(map)
  const add = map.addLayer.bind(map)
  map.addSource = (id, source) => addSource(id, source.type === 'vector' ? { type: 'geojson', data: EMPTY, promoteId: 'id' } : source)
  map.addLayer = (layer, before) => {
    const { 'source-layer': _, ...own } = layer as maplibregl.AddLayerObject & { 'source-layer'?: string }
    return add(own as maplibregl.AddLayerObject, before)
  }
}

function addLayers(ctx: LayerContext) {
  const { map } = ctx
  for (const { id, tiles } of BASE_MAPS) {
    if (!tiles) continue
    map.addSource(`base-${id}`, { type: 'raster', tiles: [tiles], tileSize: 256, bounds: SWISS_BOUNDS })
    addLayer(map, { id: `base-${id}`, type: 'raster', source: `base-${id}`, layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } })
  }
  const hikingDay = () => ''
  addTrails(ctx)
  addStages(ctx, { onSelect: none, isFavourite: () => false, isDone: () => false })
  addPlanned(ctx, { onOpen: none })
  addTrip(ctx)
  addLifts(ctx, { hikingDay })
  addStops(ctx)
  addCarSharing(ctx, { hikingDay })
  addSnow(ctx)
  addFreshSnow(ctx)
  addAvalanches(ctx)
  ensureAvalanches(map)
  addWind(ctx)
  addCentres(ctx, { onSelect: none })
  addWebcams(ctx, { onSelect: none })
  addSacHuts(ctx)
  addPlaces(ctx, { onSelect: none })
  addSports(ctx, { trail: () => undefined, onTrail: none, onRides: none })
  addMyHikes(ctx, { onOpen: none, onAddWaypoint: none, drawing: () => false })
  addWeather(ctx)

  for (const id of new Set(SAMPLES.flatMap((s) => s.layers))) show(map, id, true)
  setWinterNumbers(map, WINTER_NUMBERS)
  filterStages(map, ['literal', true], new Set([STAGE.favourite]))
  setFavouriteRides(map, [], ['cycling'])
  selectStage(map, STAGE.selected, STAGE.selectedRoute)
}

/** The samples in their cells, at the zoom the map is at */
function lay(map: maplibregl.Map) {
  const sources = new Map<string, GeoJSON.Feature[]>()
  SAMPLES.forEach((sample, i) => {
    const { x, y } = cellAt(i)
    const at = ([dx, dy]: [number, number]) => map.unproject([x + CELL.w / 2 + dx, y + CELL.h / 2 + dy]).toArray()
    for (const { source, shape, props } of sample.features) {
      const geometry: GeoJSON.Geometry =
        shape.type === 'Point' ? { type: 'Point', coordinates: at(shape.at) }
        : shape.type === 'LineString' ? { type: 'LineString', coordinates: shape.at.map(at) }
        : { type: 'Polygon', coordinates: [shape.at.map(at)] }
      sources.set(source, [...(sources.get(source) ?? []), { type: 'Feature', properties: props ?? {}, geometry }])
    }
  })
  for (const [id, features] of sources) setData(map, id, { type: 'FeatureCollection', features })
  map.setFeatureState({ source: 'stages', id: STAGE.hovered }, { hover: true })
}

/** Draws the samples on a base map (basemaps.ts' ids; light: its plain ground) at each of ZOOMS, one after the other;
 *  returns the undo */
export function drawSheets(base: string, onSheet: (zoom: number, sheet: Sheet) => void): () => void {
  const box = document.createElement('div')
  box.className = 'carto-sheet'
  box.style.width = `${SHEET.w}px`
  box.style.height = `${SHEET.h}px`
  document.body.append(box)
  const ratio = Math.min(2, Math.max(1, window.devicePixelRatio))
  const map = new maplibregl.Map({
    container: box,
    style: { version: 8, glyphs: GLYPHS, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#fcfcfc' } }] },
    center: CENTRE,
    zoom: ZOOMS[0],
    pixelRatio: ratio,
    fadeDuration: 0,
    interactive: false,
    attributionControl: false,
    canvasContextAttributes: { preserveDrawingBuffer: true }, // read back once it's drawn
  })
  let gone = false
  map.on('load', async () => {
    takeSamples(map)
    addLayers({ map, popup: new maplibregl.Popup(), busy: () => true })
    if (map.getLayer(`base-${base}`)) show(map, `base-${base}`, true)
    showTrails(map, true, base)
    for (const zoom of ZOOMS) {
      map.jumpTo({ center: middle(zoom), zoom })
      lay(map)
      await map.once('idle')
      if (gone) return
      const canvas = document.createElement('canvas')
      canvas.width = map.getCanvas().width
      canvas.height = map.getCanvas().height
      canvas.getContext('2d')!.drawImage(map.getCanvas(), 0, 0)
      onSheet(zoom, { canvas, ratio: canvas.width / box.clientWidth })
    }
    end()
  })
  const end = () => {
    if (gone) return
    gone = true
    map.remove()
    box.remove()
  }
  return end
}
