import { useEffect, useState } from 'react'
import { BarLink, CameraIcon, CarouselIcon, FullSizeIcon } from '../modes/BarLink'
import { ModeBar } from '../modes/ModeBar'
import type { Webcam } from '../../layers/webcams'
import { useWebcamPicture, webcamCredit } from './useWebcamPicture'

type Props = { webcam: Webcam; onCarousel: () => void; onClose: () => void }

/**
 * A camera's latest image: a Roundshot's 360° panorama, scrollable sideways and renewed while the panel is open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it.
 */
export function WebcamPanel({ webcam, onCarousel, onClose }: Props) {
  const { source, id, name, height_m, cam, page, host } = webcam
  const src = useWebcamPicture(webcam)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const site = (host ?? '').replace(/^www\./, '')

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
          {webcamCredit(webcam)}
        </p>
      </aside>
      <ModeBar mode="navigation" label="Webcam actions">
        <button type="button" onClick={onCarousel} title="Carousel: the webcams over the whole window, one after the other">
          <CarouselIcon />
          <span className="bar-label">Carousel</span>
        </button>
        <BarLink href={src} text="Full size" title="The image at its full size" icon={<FullSizeIcon />} />
        {about && <BarLink href={about} text={source === 'meteoswiss' ? 'About this camera' : 'Webcam page'} title={source === 'meteoswiss' ? 'About this camera, at MeteoSwiss' : "The webcam's own page"} icon={<CameraIcon />} />}
      </ModeBar>
    </>
  )
}
