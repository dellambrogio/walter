// Edit's controls in the mode bar (spec R6): the drawing tools and the way out, moved here from the My Hikes
// panel's toolbar. A new hike is saved (Save) or left (×: Stop drawing); a saved one is done (Done: saved if
// changed) or put back as it was (×: Cancel).

import { ClearIcon, DoneIcon, IconButton, LoopIcon, OutAndBackIcon, RedoIcon, ReverseIcon, SaveIcon, TOUCH, UndoIcon } from '../my-hikes/MyHikesPanel'
import { editHint } from '../my-hikes/editing'
import { ModeBar } from './ModeBar'

type Props = {
  points: number // the draft's waypoints
  saved: boolean // one of My Hikes, not a new hike
  named: boolean
  dirty: boolean
  saving: boolean
  canUndo: boolean // a change to undo (any: an added, moved or removed point, Reverse, Clear…)
  canRedo: boolean
  loop: boolean // it ends where it starts
  onUndo: () => void
  onRedo: () => void
  onLoop: () => void // back to the start
  onOutAndBack: () => void // back the same way
  onReverse: () => void
  onClear: () => void
  onSave: () => void
  onDone: () => void
  onCancel: () => void // a saved hike: back to it as saved
  onStop: () => void // a new hike: drawing left (asks first when that loses work)
}

export function EditBar(p: Props) {
  const valid = p.points >= 2 && p.named
  return (
    <ModeBar mode="edit" exitLabel={p.saved ? 'Cancel: back to it as saved' : 'Stop drawing'} onExit={p.saved ? p.onCancel : p.onStop} hint={editHint(p.points, TOUCH)}>
      <IconButton label="Undo (Ctrl+Z)" onClick={p.onUndo} disabled={!p.canUndo} icon={<UndoIcon />} />
      <IconButton label="Redo (Ctrl+Shift+Z)" onClick={p.onRedo} disabled={!p.canRedo} icon={<RedoIcon />} />
      <IconButton label="Reverse" onClick={p.onReverse} disabled={p.points < 2} icon={<ReverseIcon />} />
      <IconButton label={p.loop ? 'It ends where it starts' : 'Close the loop: back to the start'} onClick={p.onLoop} disabled={p.points < 2 || p.loop} icon={<LoopIcon />} />
      <IconButton label="Out and back: return the same way" onClick={p.onOutAndBack} disabled={p.points < 2 || p.loop} icon={<OutAndBackIcon />} />
      <IconButton label="Clear all points" onClick={p.onClear} disabled={!p.points} icon={<ClearIcon />} />
      {p.saved ? (
        <IconButton
          label={!p.named ? 'Give it a name first' : p.saving ? 'Saving…' : p.dirty ? 'Done: save the changes' : 'Done'}
          className="primary"
          onClick={p.onDone}
          disabled={p.saving || (p.dirty && !valid)}
          icon={<DoneIcon />}
        />
      ) : (
        <IconButton
          label={!p.named ? 'Give it a name first' : p.saving ? 'Saving…' : 'Save to My Hikes'}
          className="primary"
          onClick={p.onSave}
          disabled={p.saving || !valid}
          icon={<SaveIcon />}
        />
      )}
    </ModeBar>
  )
}
