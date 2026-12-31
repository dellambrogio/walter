import { useState } from 'react'
import { WEBCAM_COLOR, type Webcam } from '../../layers/webcams'
import { LookCard } from './LookCard'
import { useWebcamPicture, useWebcamTaken, webcamCredit } from './useWebcamPicture'

type Props = { webcam: Webcam; onFull: () => void; onUp: (height: number) => void; onClose: () => void }

/**
 * A camera's latest image, in its card (LookCard): a Roundshot's 360° panorama, swiped sideways and renewed while it's open
 * (MeteoSwiss's cameras and the crawl's Roundshots), or a crawled camera's own image, as its site serves it. A tap on it
 * shows it over the whole window (WebcamCarousel); under it whose it is, linked to its page.
 */
export function WebcamPanel({ webcam, onFull, onUp, onClose }: Props) {
  const { source, id, name, height_m, cam, page } = webcam
  const src = useWebcamPicture(webcam)
  const taken = useWebcamTaken(webcam, src)
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const about =
    source === 'meteoswiss'
      ? `https://www.meteoswiss.admin.ch/services-and-publications/applications/measurement-values-and-measuring-networks.html#param=messnetz-webcams&station=${id}`
      : page
  const picture = (
    <>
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
    </>
  )
  return (
    <LookCard what="webcam" color={WEBCAM_COLOR} title={name.replace(/^webcam\s+/i, '')} picture={picture} onFull={state === 'failed' ? undefined : onFull} onUp={onUp} onClose={onClose}
      line={['Webcam', source === 'meteoswiss' && height_m != null && `${height_m.toLocaleString('de-CH')} m`, taken].filter(Boolean).join(' · ')}>
      <p className="muted look-credit">
        {about ? <a href={about} target="_blank" rel="noopener noreferrer">{webcamCredit(webcam)} ↗</a> : webcamCredit(webcam)}
      </p>
    </LookCard>
  )
}
