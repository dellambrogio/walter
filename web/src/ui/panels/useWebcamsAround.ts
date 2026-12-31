import { useMemo } from 'react'
import type { Direction } from '../../layers/neighbours'
import { neighbours } from '../../layers/webcamNeighbours'
import type { Webcam, WebcamMapCollection } from '../../layers/webcams'
import type { AroundHere } from './Carousel'

/** The closest cameras with a picture each way, and how to go to them */
export function useWebcamsAround(webcams: WebcamMapCollection, webcam: Webcam, onWebcam: (webcam: Webcam) => void): AroundHere {
  return useMemo(() => {
    const near = neighbours(webcams, webcam)
    const to = (d: Direction) => {
      const n = near[d]
      return n && { name: n.webcam.name, distance_m: n.distance_m, go: () => onWebcam(n.webcam) }
    }
    return { north: to('north'), east: to('east'), south: to('south'), west: to('west') }
  }, [webcams, webcam, onWebcam])
}
