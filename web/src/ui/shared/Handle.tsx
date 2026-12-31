import type { Ref } from 'react'
import { useHandle } from './useHandle'

/** The handle, for a head with useHandle; a tap does `onTap` */
export function Handle({ label, expanded, disabled, onTap, ref }: { label: string; expanded?: boolean; disabled?: boolean; onTap: () => void; ref?: Ref<HTMLButtonElement> }) {
  return <button type="button" className="m-grip" aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onTap} ref={ref}><span /></button>
}

/** A handle on its own, that only closes: a tap or a swipe down */
export function CloseHandle({ what, label, onClose, ref }: { what: string; label: string; onClose: () => void; ref?: Ref<HTMLButtonElement> }) {
  const drag = useHandle({ what, onDown: onClose })
  return <div className="m-drag m-close-handle" {...drag}><Handle label={label} onTap={onClose} ref={ref} /></div>
}
