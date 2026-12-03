import { useEffect, useState } from 'react'
import { webcamImage, type WebcamProperties } from '../../data_providers/meteoswiss/api'

type Props = { webcam: WebcamProperties; onClose: () => void }

const REFRESH_MS = 10 * 60_000 // MeteoSwiss's cameras take a panorama every 10 minutes

/** A weather camera's latest 360° panorama, scrollable sideways, renewed while the panel is open */
export function WebcamPanel({ webcam, onClose }: Props) {
  const { id, name, height_m, cam } = webcam
  const [src, setSrc] = useState(() => webcamImage(cam, 'default'))
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  // Another camera remounts the panel (key), so this only renews the image
  useEffect(() => {
    const timer = setInterval(() => setSrc(webcamImage(cam, 'default')), REFRESH_MS)
    return () => clearInterval(timer)
  }, [cam])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <aside className="panel webcam-panel" aria-live="polite">
      <button className="close" onClick={onClose} aria-label="Close webcam">
        ×
      </button>
      <h2>{name}</h2>
      <p className="muted">MeteoSwiss weather camera{height_m != null && `, ${height_m} m`} · new panorama every 10 minutes</p>
      <div className="webcam-pano" aria-busy={!loaded}>
        {failed ? (
          <p className="err">The panorama could not be loaded.</p>
        ) : (
          <img
            key={src}
            src={src}
            alt={`Latest 360° panorama from ${name}`}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        )}
        {!loaded && !failed && <p className="muted webcam-loading">Loading…</p>}
      </div>
      <p className="webcam-links">
        <a href={src} target="_blank" rel="noopener noreferrer">
          Full size ↗
        </a>
        <a
          href={`https://www.meteoswiss.admin.ch/services-and-publications/applications/measurement-values-and-measuring-networks.html#param=messnetz-webcams&station=${id}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          About this camera ↗
        </a>
      </p>
      <p className="muted webcam-credit">© MeteoSwiss, images by Roundshot</p>
    </aside>
  )
}
