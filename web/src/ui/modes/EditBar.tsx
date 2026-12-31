// Edit's controls in the mode bar (spec R6): the drawing tools and the way out, moved here from the My Hikes
// panel's toolbar, each with its text under its icon. A new hike is saved (Save), a saved one done (Done: saved if
// changed). The panel's × leaves, on a phone, which has none, Cancel; Escape too (a new hike: stop drawing; a saved one: back to it as it was).

import { ClearIcon, DoneIcon, IconButton, LoopIcon, RedoIcon, ReverseIcon, SaveIcon, UndoIcon } from '../my-hikes/MyHikesPanel'
import { X } from 'lucide-react'
import { useWide } from '../shared/useWide'
import { ModeBar } from './ModeBar'

type Props = {
  points: number // the draft's waypoints
  saved: boolean // one of My Hikes, not a new hike
  named: boolean
  unrouted: boolean // a point can't be reached: no line to save
  dirty: boolean
  saving: boolean
  canUndo: boolean // a change to undo (any: an added, moved or removed point, Reverse, Clear…)
  canRedo: boolean
  loop: boolean // it ends where it starts
  onUndo: () => void
  onRedo: () => void
  onLoop: () => void // back to the start
  onReverse: () => void
  onClear: () => void
  onSave: () => void
  onDone: () => void
  onCancel: () => void // a saved hike: back to it as saved
  onStop: () => void // a new hike: drawing left (asks first when that loses work)
}

export function EditBar(p: Props) {
  const valid = p.points >= 2 && p.named && !p.unrouted
  const wide = useWide()
  const why = p.unrouted ? 'No route through these points yet' : !p.named ? 'Give it a name first' : p.saving ? 'Saving…' : null
  return (
    <ModeBar mode="edit" onExit={p.saved ? p.onCancel : p.onStop}>
      <IconButton label="Undo (Ctrl+Z)" text="Undo" onClick={p.onUndo} disabled={!p.canUndo} icon={<UndoIcon />} />
      <IconButton label="Redo (Ctrl+Shift+Z)" text="Redo" onClick={p.onRedo} disabled={!p.canRedo} icon={<RedoIcon />} />
      <IconButton label="Reverse" text="Reverse" onClick={p.onReverse} disabled={p.points < 2} icon={<ReverseIcon />} />
      <IconButton label={p.loop ? 'It ends where it starts' : 'Close the loop: back to the start'} text="Loop" onClick={p.onLoop} disabled={p.points < 2 || p.loop} icon={<LoopIcon />} />
      <IconButton label="Clear all points" text="Clear" onClick={p.onClear} disabled={!p.points} icon={<ClearIcon />} />
      {!wide && <IconButton label={p.saved ? 'Cancel: back to it as saved' : 'Cancel: stop drawing'} text="Cancel" onClick={p.saved ? p.onCancel : p.onStop} icon={<X size={18} aria-hidden="true" />} />}
      {p.saved ? (
        <IconButton
          label={why ?? (p.dirty ? 'Done: save the changes' : 'Done')}
          text="Done"
          className="primary"
          onClick={p.onDone}
          disabled={p.saving || (p.dirty && !valid)}
          icon={<DoneIcon />}
        />
      ) : (
        <IconButton
          label={why ?? 'Save to My Hikes'}
          text="Save"
          className="primary"
          onClick={p.onSave}
          disabled={p.saving || !valid}
          icon={<SaveIcon />}
        />
      )}
    </ModeBar>
  )
}
