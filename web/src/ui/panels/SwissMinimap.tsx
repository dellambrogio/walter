import { memo, useState, type MouseEvent } from 'react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import type { Stop } from './Carousel'
import { BORDER, fromMinimap, onMinimap, SIZE } from './switzerland'

type Props = { name: string; at: LonLat; dots: LonLat[]; closest: (at: LonLat) => Stop | null }

/**
 * Where in Switzerland a place is, among the others of its kind (faint dots). A click goes to the one closest to
 * it, highlighted under the mouse; the keyboard has the carousel's arrows for that.
 */
export function SwissMinimap({ name, at, dots, closest }: Props) {
  const [over, setOver] = useState<Stop | null>(null)
  const [x, y] = onMinimap(at)
  const under = (e: MouseEvent<SVGSVGElement>) => {
    const toScreen = e.currentTarget.getScreenCTM()
    if (!toScreen) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(toScreen.inverse())
    return closest(fromMinimap(p.x, p.y))
  }
  const [overX, overY] = over ? onMinimap(over.at) : [0, 0]
  return (
    <svg
      className="webcam-carousel-minimap"
      viewBox={`-6 -6 ${SIZE.width + 12} ${SIZE.height + 12}`}
      role="img"
      aria-label={`${name} on the map of Switzerland`}
      onPointerMove={(e) => e.pointerType !== 'touch' && setOver(under(e))}
      onPointerLeave={() => setOver(null)}
      onClick={(e) => {
        const to = over ?? under(e) // the one highlighted, if any: a click's place is rounded
        if (to && !(to.at[0] === at[0] && to.at[1] === at[1])) to.go()
      }}
    >
      {over && <title>{over.name}</title>}
      <Country dots={dots} />
      <circle className="here" cx={x} cy={y} r={9} />
      {over && <circle className="over" cx={overX} cy={overY} r={6} />}
    </svg>
  )
}

/** The same for every place: drawn once */
const Country = memo(function Country({ dots }: { dots: LonLat[] }) {
  return (
    <>
      <path d={BORDER} />
      {dots.map((at, i) => {
        const [x, y] = onMinimap(at)
        return <circle key={i} cx={x} cy={y} r={dots.length > 2000 ? 1 : 2} />
      })}
    </>
  )
})
