// The Panorama's panel: the view from the point picked on the map (PanoramaView.tsx)

import type { ComponentProps } from 'react'
import { PanoramaView } from './PanoramaView'
import { CloseIcon } from '../shared/CloseIcon'

type Props = Omit<ComponentProps<typeof PanoramaView>, 'children'> & { onClose: () => void }

export function PanoramaPanel({ onClose, ...view }: Props) {
  return (
    <aside className="panel panorama-panel" aria-label="Panorama: the view from a point">
      <button className="close pill" onClick={onClose} aria-label="Close panorama">
        <CloseIcon />
      </button>
      <h2>Panorama</h2>
      <PanoramaView {...view} />
    </aside>
  )
}
