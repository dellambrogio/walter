// The Panorama's panel: the view from the point picked on the map (PanoramaView.tsx)

import type { ComponentProps } from 'react'
import { PanoramaView } from './PanoramaView'
import { CloseIcon } from '../shared/CloseIcon'
import { CloseHandle } from '../shared/Handle'
import { useWide } from '../shared/useWide'

type Props = Omit<ComponentProps<typeof PanoramaView>, 'children'> & { onClose: () => void }

export function PanoramaPanel({ onClose, ...view }: Props) {
  const wide = useWide()
  return (
    <aside className="panel panorama-panel" aria-label="Panorama: the view from a point">
      {wide ? <button className="close pill" onClick={onClose} aria-label="Close panorama"><CloseIcon /></button> : <CloseHandle what=".panel" label="Close panorama" onClose={onClose} />}
      <h2>Panorama</h2>
      <PanoramaView {...view} />
    </aside>
  )
}
