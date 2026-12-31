// The page Legend of the Layers sheet: legendGroups.ts, drawn, and the map's scale

import { useEffect, useRef, type ReactNode } from 'react'
import * as maplibregl from 'maplibre-gl'
import { ICON_RATIO } from '../../layers/signs'
import { legendGroups, type Group, type LineEntry, type OnMap } from './legendGroups'

const WIDTH = 4 // a line's, px

/** A stretch of a line, on the white edge the map gives it */
const Line = ({ color, dash }: LineEntry) => (
  <svg width="36" height="10" viewBox="0 0 36 10" aria-hidden="true">
    <path d="M0 5h36" stroke="#fff" strokeWidth={WIDTH + 3} />
    <path d="M0 5h36" stroke={color} strokeWidth={WIDTH} strokeDasharray={dash?.map((d) => d * WIDTH).join(' ')} />
  </svg>
)

/** A sign as the map draws it */
function Sign({ draw }: { draw: () => ImageData }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const image = draw()
    c.width = image.width
    c.height = image.height
    c.style.width = `${Math.min(image.width / ICON_RATIO, 22)}px`
    c.getContext('2d')?.putImageData(image, 0, 0)
  }, [draw])
  return <span className="sign" aria-hidden="true"><canvas ref={canvas} /></span>
}

function Part<T extends { name: string }>({ title, groups, show }: { title: string; groups: Group<T>[]; show: (entry: T) => ReactNode }) {
  if (!groups.length) return null
  return (
    <section aria-label={title}>
      <h3 className="m-rows-title">{title}</h3>
      <div className="m-legend">
        {groups.map((g) => (
          <div key={g.id}>
            <h4>{g.title}{g.far && <small> · zoom in to see</small>}</h4>
            <ul>{g.entries.map((e) => <li key={e.name}>{show(e)}{e.name}</li>)}</ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/** MapLibre's own, kept up to date as the map moves */
function Scale({ map }: { map: maplibregl.Map }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const control = new maplibregl.ScaleControl({ maxWidth: 140 })
    box.current?.appendChild(control.onAdd(map))
    return () => control.onRemove()
  }, [map])
  return <div ref={box} className="m-legend m-legend-scale" />
}

export function Legend({ map, on }: { map: maplibregl.Map | null; on: OnMap }) {
  const { lines, areas, signs } = legendGroups(on)
  return (
    <>
      <Part title="Lines" groups={lines} show={(e) => <Line {...e} />} />
      <Part title="Areas" groups={areas} show={(e) => <i style={{ background: e.background }} aria-hidden="true" />} />
      <Part title="Signs" groups={signs} show={(e) => <Sign draw={e.draw} />} />
      {map && <section aria-label="Scale"><h3 className="m-rows-title">Scale</h3><Scale map={map} /></section>}
    </>
  )
}
