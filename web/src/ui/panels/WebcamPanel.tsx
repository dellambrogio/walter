import { useEffect, useRef, useState } from 'react'
import { FullSizeIcon } from '../modes/BarLink'
import { WEBCAM_COLOR, type Webcam, type WebcamMapCollection } from '../../layers/webcams'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { useHandle } from '../shared/useHandle'
import { useWide } from '../shared/useWide'
import { Nearby } from './Nearby'
import { useWebcamPicture, useWebcamTaken, webcamCredit } from './useWebcamPicture'
import { useWebcamsAround } from './useWebcamsAround'

type Props = {
  webcam: Webcam
  webcams: WebcamMapCollection
  onWebcam: (webcam: Webcam) => void // one nearby
  onFull: () => void
  onClose: () => void
}

/**
 * A camera's latest image, in a card as a hike's: a Roundshot's 360° panorama, swiped sideways and renewed while it's open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it. A tap on it
 * shows it over the whole window (WebcamCarousel); under it the closest cameras, and whose it is, linked to its page.
 * On a phone the card folds to its name, by its grip or a swipe down; another swipe down closes it.
 */
export function WebcamPanel({ webcam, webcams, onWebcam, onFull, onClose }: Props) {
  const { source, id, name, height_m, cam, page } = webcam
  const src = useWebcamPicture(webcam)
  const taken = useWebcamTaken(webcam, src)
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const [folded, setFolded] = useState(false)
  const wide = useWide()
  const open = wide || !folded
  const around = useWebcamsAround(webcams, webcam, onWebcam)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // How much of the map it covers, for what floats above it and what the map is moved to show
  useEffect(() => {
    const card = ref.current
    if (!card) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--sheet-peek', `${card.offsetHeight}px`))
    observer.observe(card)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--sheet-peek')
    }
  }, [])

  const swipe = useHandle({ what: '.m-card', onDown: (far) => (open && !far ? setFolded(true) : onClose()), onUp: () => setFolded(false) })
  const about =
    source === 'meteoswiss'
      ? `https://www.meteoswiss.admin.ch/services-and-publications/applications/measurement-values-and-measuring-networks.html#param=messnetz-webcams&station=${id}`
      : page
  const line = ['Webcam', source === 'meteoswiss' && height_m != null && `${height_m.toLocaleString('de-CH')} m`, taken].filter(Boolean).join(' · ')
  return (
    <div className="m-shell">
      <aside className="m-card webcam-panel" aria-live="polite" ref={ref}>
        <div className="m-drag" {...(wide ? {} : swipe)}>
          <div className="m-card-head">
            {!wide && <Handle label={open ? 'Show less' : 'Show more'} expanded={open} onTap={() => setFolded(open)} />}
            <p className="muted"><span className="swatch" style={{ background: WEBCAM_COLOR }} /> {line}</p>
            <button type="button" className="close pill" aria-label="Close webcam" onClick={onClose}><CloseIcon /></button>
          </div>
          <h2>{name.replace(/^webcam\s+/i, '')}</h2>
        </div>
        {open && (
          <>
            <div className="webcam-look">
              <div className={cam ? 'webcam-pano' : 'webcam-photo'} aria-busy={state === 'loading'}>
                {state === 'failed' ? (
                  <p className="webcam-loading" role="status">The image could not be loaded.</p>
                ) : (
                  <img
                    key={src}
                    src={src}
                    alt={`Latest ${cam ? '360° panorama' : 'image'} from ${name}`}
                    referrerPolicy={source === 'crawl' ? 'no-referrer' : undefined}
                    onLoad={() => setState('shown')}
                    onError={() => setState('failed')}
                    onClick={onFull}
                  />
                )}
                {state === 'loading' && <p className="muted webcam-loading">Loading…</p>}
              </div>
              {cam && state === 'shown' && <span className="webcam-round" aria-hidden="true">↔ 360°</span>}
              {state !== 'failed' && <button type="button" className="webcam-full" aria-label="Full screen" title="Full screen" onClick={onFull}><FullSizeIcon /></button>}
            </div>
            <h3>Nearby</h3>
            <Nearby around={around} what="webcam" />
            <p className="muted webcam-credit">
              {about ? <a href={about} target="_blank" rel="noopener noreferrer">{webcamCredit(webcam)} ↗</a> : webcamCredit(webcam)}
            </p>
          </>
        )}
      </aside>
    </div>
  )
}
