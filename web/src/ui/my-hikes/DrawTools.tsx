// The tools a hike is drawn with, in its card: a row of icons, each with its text below

import type { ReactNode } from 'react'

export type Tools = {
  points: number // the draft's waypoints
  canUndo: boolean // a change to undo (any: an added, moved or removed point, Reverse, Clear…)
  canRedo: boolean
  loop: boolean // it ends where it starts
  onUndo: () => void
  onRedo: () => void
  onLoop: () => void // back to the start
  onReverse: () => void
  onClear: () => void
}

export function DrawTools(p: Tools) {
  return (
    <div className="draw-tools" role="toolbar" aria-label="Draw">
      <Tool text="Undo" title="Undo (Ctrl+Z)" onClick={p.onUndo} disabled={!p.canUndo} icon={<UndoIcon />} />
      <Tool text="Redo" title="Redo (Ctrl+Shift+Z)" onClick={p.onRedo} disabled={!p.canRedo} icon={<RedoIcon />} />
      <Tool text="Reverse" title="Start where it ends" onClick={p.onReverse} disabled={p.points < 2} icon={<ReverseIcon />} />
      <Tool text="Loop" title={p.loop ? 'It ends where it starts' : 'Close the loop: back to the start'} onClick={p.onLoop} disabled={p.points < 2 || p.loop} icon={<LoopIcon />} />
      <Tool text="Clear" title="Clear all points" onClick={p.onClear} disabled={!p.points} icon={<ClearIcon />} />
    </div>
  )
}

const Tool = ({ text, title, icon, onClick, disabled }: { text: string; title: string; icon: ReactNode; onClick: () => void; disabled: boolean }) => (
  <button type="button" className="draw-tool" title={title} onClick={onClick} disabled={disabled}>{icon}<span>{text}</span></button>
)

export function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
const UndoIcon = () => (
  <Glyph>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Glyph>
)
const RedoIcon = () => (
  <Glyph>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Glyph>
)
const LoopIcon = () => (
  <Glyph>
    <path d="M20 12a8 8 0 1 1-2.3-5.6" />
    <path d="M18 2.5v4.2h-4.2" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </Glyph>
)
const ReverseIcon = () => (
  <Glyph>
    <path d="M7 4L3 8l4 4" />
    <path d="M3 8h18" />
    <path d="M17 12l4 4-4 4" />
    <path d="M21 16H3" />
  </Glyph>
)
const ClearIcon = () => (
  <Glyph>
    <path d="M20 20H9L4.5 15.5a2 2 0 0 1 0-2.8L13 4.2a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L11 20" />
    <path d="M9 9.5l6.5 6.5" />
  </Glyph>
)
