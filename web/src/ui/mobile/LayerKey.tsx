// What the colours of an area layer stand for, under the tiles of the Layers sheet. The tiles are geo.admin.ch's, and so are the colours, from its legends;
// a layer of signs needs none, as its tile has the sign.

import type { CSSProperties } from 'react'

type Colour = { name: string; style: CSSProperties; line?: true }

const fill = (name: string, background: string): Colour => ({ name, style: { background } })
// The parks are hatched: cut out of their legend, which is only in German (a swatch of 18 × 12 px every 17 px)
const park = (name: string, row: number): Colour => ({
  name, style: { background: `url(https://api3.geo.admin.ch/static/images/legends/ch.bafu.schutzgebiete-paerke_nationaler_bedeutung_en.png) -5px -${5 + 17 * row}px no-repeat #fff` },
})

const KEYS: Record<string, Colour[] | undefined> = {
  steep: [fill('30–35°', '#f2e50a'), fill('35–40°', '#f46f24'), fill('40–45°', '#de055b'), fill('45–50°', '#c889bb'), fill('over 50°', '#4b4b4b')],
  wildlife: [fill('Rest zone, binding', '#ff9b8d'), fill('Rest zone, recommended', '#ffe680'), { name: 'Path allowed', style: { background: '#139800' }, line: true }],
  dogs: [fill('Dogs guard the herds here in summer', '#ffb300')],
  parks: [park('Swiss National Park', 0), park('Regional nature park', 2), park('Nature discovery park', 3)],
}

export function LayerKey({ id, label }: { id: string; label: string }) {
  const colours = KEYS[id]
  if (!colours) return null
  return (
    <ul className="m-key" aria-label={label}>
      <li className="name">{label}</li>
      {colours.map((c) => <li key={c.name}><span className={c.line && 'line'} style={c.style} aria-hidden="true" />{c.name}</li>)}
    </ul>
  )
}
