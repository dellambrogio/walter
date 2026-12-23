import { useEffect, useState } from 'react'
import { webcamImage } from '../../data_providers/meteoswiss/api'
import type { Webcam } from '../../layers/webcams'

const REFRESH_MS = 10 * 60_000 // a Roundshot takes a panorama every 10 minutes

/** The image a camera shows now: a Roundshot's latest panorama (a new link every 10 minutes), or its own image */
function imageOf(webcam: Webcam): string {
  return webcam.cam ? webcamImage(webcam.cam, 'default') : (webcam.image ?? '')
}

/** A camera's latest image, a panorama's link renewed while it's shown. Another camera remounts what uses it (key). */
export function useWebcamPicture(webcam: Webcam): string {
  const [src, setSrc] = useState(() => imageOf(webcam))
  const { cam } = webcam
  useEffect(() => {
    if (!cam) return
    const timer = setInterval(() => setSrc(webcamImage(cam, 'default')), REFRESH_MS)
    return () => clearInterval(timer)
  }, [cam])
  return src
}

/** Whose images they are, as the credit says it */
export function webcamCredit({ source, host, cam }: Webcam): string {
  if (source === 'meteoswiss') return '© MeteoSwiss, images by Roundshot'
  return `© ${(host ?? '').replace(/^www\./, '')}${cam ? ', images by Roundshot' : ''}`
}
