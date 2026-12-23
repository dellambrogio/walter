import { memo, useMemo } from 'react'
import { placeOf } from '../../layers/webcamNeighbours'
import { hasPicture, type Webcam, type WebcamMapCollection } from '../../layers/webcams'
import { BORDER, onMinimap, SIZE } from './switzerland'

/** Where in Switzerland a camera is, among the others with a picture (faint dots) */
export function SwissMinimap({ webcam, webcams }: { webcam: Webcam; webcams: WebcamMapCollection }) {
  const at = useMemo(() => placeOf(webcams, webcam), [webcams, webcam])
  if (!at) return null
  const [x, y] = onMinimap(at)
  return (
    <svg className="webcam-carousel-minimap" viewBox={`-6 -6 ${SIZE.width + 12} ${SIZE.height + 12}`} role="img" aria-label={`${webcam.name} on the map of Switzerland`}>
      <Country webcams={webcams} />
      <circle className="here" cx={x} cy={y} r={9} />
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
