import { memo, useMemo, useState, type MouseEvent } from 'react'
import { closestTo, placeOf } from '../../layers/webcamNeighbours'
import { hasPicture, type Webcam, type WebcamMapCollection } from '../../layers/webcams'
import { BORDER, fromMinimap, onMinimap, SIZE } from './switzerland'

type Props = { webcam: Webcam; webcams: WebcamMapCollection; onWebcam: (webcam: Webcam) => void }

/**
 * Where in Switzerland a camera is, among the others with a picture (faint dots). A click goes to the one closest to
 * it, highlighted under the mouse; the keyboard has the carousel's arrows for that.
 */
export function SwissMinimap({ webcam, webcams, onWebcam }: Props) {
  const [over, setOver] = useState<Webcam | null>(null)
  const at = useMemo(() => placeOf(webcams, webcam), [webcams, webcam])
  const overAt = useMemo(() => over && placeOf(webcams, over), [webcams, over])
  if (!at) return null
  const [x, y] = onMinimap(at)
  const closest = (e: MouseEvent<SVGSVGElement>) => {
    const toScreen = e.currentTarget.getScreenCTM()
    if (!toScreen) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(toScreen.inverse())
    return closestTo(webcams, fromMinimap(p.x, p.y))
  }
  const [overX, overY] = overAt ? onMinimap(overAt) : [0, 0]
  return (
    <svg
      className="webcam-carousel-minimap"
      viewBox={`-6 -6 ${SIZE.width + 12} ${SIZE.height + 12}`}
      role="img"
      aria-label={`${webcam.name} on the map of Switzerland`}
      onPointerMove={(e) => e.pointerType !== 'touch' && setOver(closest(e))}
      onPointerLeave={() => setOver(null)}
      onClick={(e) => {
        const to = over ?? closest(e) // the one highlighted, if any: a click's place is rounded
        if (to && !(to.source === webcam.source && to.id === webcam.id)) onWebcam(to)
      }}
    >
      {over && <title>{over.name}</title>}
      <Country webcams={webcams} />
      <circle className="here" cx={x} cy={y} r={9} />
      {overAt && <circle className="over" cx={overX} cy={overY} r={6} />}
    </svg>
  )
}

/** The same for every camera: drawn once */
const Country = memo(function Country({ webcams }: { webcams: WebcamMapCollection }) {
  return (
    <>
      <path d={BORDER} />
      {webcams.features
        .filter((f) => hasPicture(f.properties))
        .map((f) => {
          const [x, y] = onMinimap([f.geometry.coordinates[0], f.geometry.coordinates[1]])
          return <circle key={`${f.properties.source}:${f.properties.id}`} cx={x} cy={y} r={2} />
        })}
    </>
  )
})
