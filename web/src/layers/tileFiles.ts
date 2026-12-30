// The static bundle's vector tiles (the stages, the hiking trails): one PMTiles file each, read in parts with HTTP
// range requests

import * as maplibregl from 'maplibre-gl'
import { PMTiles, Protocol } from 'pmtiles'
import { TileFileSource } from '../data_providers/tileFile'

const protocol = new Protocol()
maplibregl.addProtocol('pmtiles', protocol.tile)

/** The source's url for a tile file of the bundle */
export function tileFileUrl(file: string): string {
  const url = new URL(file, window.location.href).href
  if (!protocol.get(url)) protocol.add(new PMTiles(new TileFileSource(url)))
  return `pmtiles://${url}`
}
