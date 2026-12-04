// Look at's bar on top of the map: what to do next while picking, then where you look and the way back (R3, R9).

import type { LookAtStep } from './useLookAt'

type Props = {
  step: LookAtStep
  hint: string | null
  target?: string // in the view: e.g. "Eiger · 28 km E"
  onCancel: () => void
  onMove?: () => void
  onLook?: () => void
}

const touch = () => matchMedia('(hover: none)').matches

export function LookAtBar({ step, hint, target, onCancel, onMove, onLook }: Props) {
  const click = touch() ? 'Tap' : 'Click'
  const text =
    step === 'from' ? `${click} where you'd stand`
    : step === 'to' ? `${click} what you look at`
    : step === 'move' ? 'Drag the points, then Look'
    : target ? <><b>Look at</b> {target}</> : <b>Look at</b>
  const inView = step === 'view' || step === 'move'
  return (
    <div className="lookat-bar" role="status" aria-live="polite">
      <span className="lookat-text">{hint ?? text}</span>
      {step === 'view' && onMove && <button type="button" onClick={onMove}>Move</button>}
      {step === 'move' && onLook && <button type="button" className="primary" onClick={onLook}>Look</button>}
      <button type="button" onClick={onCancel}>{inView ? 'Back' : 'Cancel'}</button>
    </div>
  )
}
