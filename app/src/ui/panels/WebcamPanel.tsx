import { useEffect, useState } from 'react'
import { BarLink, CameraIcon, FullSizeIcon } from '../modes/BarLink'
import { ModeBar } from '../modes/ModeBar'
import { WEBCAM_COLOR, type Webcam } from '../../layers/webcams'
import { Section } from '../sections/Section'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { useWebcamPicture, useWebcamTaken, webcamCredit } from './useWebcamPicture'

type Props = { webcam: Webcam; onFull: () => void; onClose: () => void }

/**
 * A camera's latest image: a Roundshot's 360° panorama, scrollable sideways and renewed while the panel is open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it.
 * Laid out as a place's panel (PlacePanel); Full screen shows it over the whole window (WebcamCarousel).
 */
export function WebcamPanel({ webcam, onFull, onClose }: Props) {
  const { source, id, name, height_m, cam, page, host } = webcam
  const src = useWebcamPicture(webcam)
  const taken = useWebcamTaken(webcam, src)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const site = (host ?? '').replace(/^www\./, '')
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
          <p className="eyebrow">
            <span className="swatch" style={{ background: WEBCAM_COLOR }} />
            Webcam
          </p>
          <Section className="route-head" title={name}>
            <p className="stage-line">
              {source === 'meteoswiss'
                ? 'MeteoSwiss weather camera · new panorama every 10 minutes'
                : `Webcam of ${site} · its latest ${cam ? 'panorama' : 'image'}`}
            </p>
            {(height || taken) && (
              <dl className="stats">
                {height && (
                  <div>
                    <dt>Height</dt>
                    <dd>{height}</dd>
                  </div>
                )}
                {taken && (
                  <div>
                    <dt>Taken</dt>
                    <dd>{taken}</dd>
                  </div>
                )}
              </dl>
            )}
          </Section>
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
          <p className="muted webcam-credit">{webcamCredit(webcam)}</p>
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="webcam" />
      </aside>
      <ModeBar mode="navigation" label="Webcam actions">
        {about && <BarLink href={about} text={source === 'meteoswiss' ? 'About this camera' : 'Webcam page'} title={source === 'meteoswiss' ? 'About this camera, at MeteoSwiss' : "The webcam's own page"} icon={<CameraIcon />} />}
        <button type="button" onClick={onFull} title="Full screen: the webcams over the whole window, one after the other">
          <FullSizeIcon />
          <span className="bar-label">Full screen</span>
        </button>
      </ModeBar>
    </>
  )
}
