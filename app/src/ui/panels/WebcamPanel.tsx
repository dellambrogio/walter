import { useEffect, useState } from 'react'
import { FullSizeIcon } from '../modes/BarLink'
import { ModeBar } from '../modes/ModeBar'
import { WEBCAM_COLOR, type Webcam } from '../../layers/webcams'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { useWebcamPicture, useWebcamTaken, webcamCredit } from './useWebcamPicture'

type Props = { webcam: Webcam; onFull: () => void; onClose: () => void }

/**
 * A camera's latest image: a Roundshot's 360° panorama, scrollable sideways and renewed while the panel is open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it.
 * Its name, the picture, then whose it is, how fresh it is and its page; Full screen shows it over the whole window (WebcamCarousel).
 */
export function WebcamPanel({ webcam, onFull, onClose }: Props) {
  const { source, id, name, height_m, cam, page } = webcam
  const src = useWebcamPicture(webcam)
  const taken = useWebcamTaken(webcam, src)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const height = source === 'meteoswiss' && height_m != null ? `${height_m.toLocaleString('de-CH')} m` : null
  // As a place's, but on a phone it opens half up: the picture is what it's for
  const [snap, setSnap] = useSheet(`${source}:${id}`, 'half', 'webcam')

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
      <aside className={`panel webcam-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close webcam" onFull={onFull} what="webcam"
          summary={<SheetSummary swatch={WEBCAM_COLOR} title={name} line={['Webcam', height].filter(Boolean).join(' · ')} />} />
        <SheetBody>
          <section className="fold route-head">
            <h3 className="fold-head look-name">
              <span className="swatch" style={{ background: WEBCAM_COLOR }} />
              <span>Webcam: {name.replace(/^webcam\s+/i, '')}</span>
            </h3>
          </section>
          <section className="fold webcam-look">
            <div className={cam ? 'webcam-pano' : 'webcam-photo'} aria-busy={!loaded && !failed}>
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
          </section>
          <ul className="look-notes">
            <li>{webcamCredit(webcam)}</li>
            <li>{cam ? `${taken ? `Taken: ${taken} · a` : 'A'} new panorama every 10 minutes` : 'The latest image from its site'}</li>
            {about && (
              <li>
                <a href={about} target="_blank" rel="noopener noreferrer">
                  {source === 'meteoswiss' ? 'Webcam page at MeteoSwiss' : 'Webcam page'} ↗
                </a>
              </li>
            )}
          </ul>
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="webcam" />
      </aside>
      <ModeBar mode="navigation" label="Webcam actions">
        <button type="button" onClick={onFull} title="Full screen: the webcams over the whole window, one after the other">
          <FullSizeIcon />
          <span className="bar-label">Full screen</span>
        </button>
      </ModeBar>
    </>
  )
}
