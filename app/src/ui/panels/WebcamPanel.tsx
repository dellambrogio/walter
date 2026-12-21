import { useEffect, useState } from 'react'
import { webcamImage } from '../../data_providers/meteoswiss/api'
import { BarLink, CameraIcon, FullSizeIcon } from '../modes/BarLink'
import { ModeBar } from '../modes/ModeBar'
import type { Webcam } from '../../layers/webcams'

type Props = { webcam: Webcam; onClose: () => void }

const REFRESH_MS = 10 * 60_000 // a Roundshot takes a panorama every 10 minutes

/** The image a camera shows now: a Roundshot's latest panorama (a new link every 10 minutes), or its own image */
function imageOf(webcam: Webcam): string {
  return webcam.cam ? webcamImage(webcam.cam, 'default') : (webcam.image ?? '')
}

/**
 * A camera's latest image: a Roundshot's 360° panorama, scrollable sideways and renewed while the panel is open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it.
 */
export function WebcamPanel({ webcam, onClose }: Props) {
  const { source, id, name, height_m, cam, page, host } = webcam
  const [src, setSrc] = useState(() => imageOf(webcam))
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const site = (host ?? '').replace(/^www\./, '')

  // Another camera remounts the panel (key), so this only renews a panorama
  useEffect(() => {
    if (!cam) return
    const timer = setInterval(() => setSrc(webcamImage(cam, 'default')), REFRESH_MS)
    return () => clearInterval(timer)
  }, [cam])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const about =
    source === 'meteoswiss'
      ? `https://www.meteoswiss.admin.ch/services-and-publications/applications/measurement-values-and-measuring-networks.html#param=messnetz-webcams&station=${id}`
      : page
  return (
    <>
      <aside className="panel webcam-panel" aria-live="polite">
        <button className="close" onClick={onClose} aria-label="Close webcam">
          ×
        </button>
        <h2>{name}</h2>
        <p className="muted">
          {source === 'meteoswiss'
            ? `MeteoSwiss weather camera${height_m != null ? `, ${height_m} m` : ''} · new panorama every 10 minutes`
            : cam
              ? `Webcam of ${site} · its latest panorama`
              : `Webcam of ${site} · its latest image`}
        </p>
        <div className={cam ? 'webcam-pano' : 'webcam-photo'} aria-busy={!loaded}>
          {failed ? (
            <p className="err">The image could not be loaded.</p>
          ) : (
            <img
              key={src}
              src={src}
              alt={`Latest ${cam ? '360° panorama' : 'image'} from ${name}`}
              referrerPolicy={source === 'crawl' ? 'no-referrer' : undefined}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
            />
          )}
          {!loaded && !failed && <p className="muted webcam-loading">Loading…</p>}
        </div>
        <p className="muted webcam-credit">
          {source === 'meteoswiss' ? '© MeteoSwiss, images by Roundshot' : `© ${site}${cam ? ', images by Roundshot' : ''}`}
        </p>
      </aside>
      <ModeBar mode="navigation" label="Webcam actions">
        <BarLink href={src} text="Full size" title="The image at its full size" icon={<FullSizeIcon />} />
        {about && <BarLink href={about} text={source === 'meteoswiss' ? 'About this camera' : 'Webcam page'} title={source === 'meteoswiss' ? 'About this camera, at MeteoSwiss' : "The webcam's own page"} icon={<CameraIcon />} />}
      </ModeBar>
    </>
  )
}
