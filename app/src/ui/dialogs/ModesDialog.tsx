import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { FolderIconView } from '../dock/icons'
import { itemTile } from '../dock/tiles'
import {
  addFolder, copyMode, deleteFolder, FOLDER_ICONS, isFixed, isOn, moveFolder, moveItem, nameProblem, offItems, removeItem, renameFolder, renameMode,
  setAction, setFolderIcon, setRelief, stackIcon, stackLabel, suggestFolder, validFolderName, type Capability, type DockStack, type FolderIcon,
  type Mode, type SwitchAction,
} from '../modes/modes'
import { FEATURES } from '../shared/features'

type Props = {
  modes: Mode[] // the built-in ones, then the visitor's own
  current: Mode
  onChange: (custom: Mode[]) => void // the visitor's own modes after an edit, a copy or a delete
  onClose: () => void
}

// What the build has: the editor offers nothing the app can't show
const inBuild = (c: Capability) => (c === 'draw' ? FEATURES.drawHike : c === 'my-hikes' || c === 'copy' ? FEATURES.myHikes : c === 'photos' ? FEATURES.photos : true)
const ACTIONS: { id: SwitchAction; label: string }[] = [
  { id: 'copy', label: 'Copy to My Hikes, in the stage panel' },
  { id: 'photos', label: 'The stage’s photos' },
]
// The folders' icons offered (the hiking day's and the base map's are their own)
const PICKABLE = FOLDER_ICONS.filter((i) => i !== 'day' && i !== 'base')

/** Summer, winter and your own modes: copy one to make your own, then edit its dock and what it turns on. Every
 *  change is saved and applied at once. */
export function ModesDialog({ modes, current, onChange, onClose }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const custom = modes.filter((m) => m.custom)
  const mode = custom.find((m) => m.id === editing)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const save = (next: Mode) => onChange(custom.map((m) => (m.id === next.id ? next : m)))
  const copy = (m: Mode) => {
    const made = copyMode(m, modes)
    onChange([...custom, made])
    setEditing(made.id)
  }
  const remove = (m: Mode) => {
    if (!window.confirm(`Delete the mode “${m.name}”?`)) return
    onChange(custom.filter((c) => c.id !== m.id))
  }

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog modes" role="dialog" aria-modal="true" aria-label="Modes">
        <header>
          {mode ? (
            <button className="back" aria-label="Back to the modes" onClick={() => setEditing(null)}>‹</button>
          ) : null}
          <h2>{mode ? 'Edit mode' : 'Modes'}</h2>
          <button className="close" aria-label="Close" onClick={onClose}>×</button>
        </header>
        {mode ? (
          <ModeEditor key={mode.id} mode={mode} modes={modes} onChange={save} />
        ) : (
          <>
            <section className="settings-section">
              <h3>Built in</h3>
              {modes.filter((m) => !m.custom).map((m) => (
                <ModeRow key={m.id} mode={m} current={m.id === current.id}>
                  <button onClick={() => copy(m)}>Copy</button>
                </ModeRow>
              ))}
            </section>
            <section className="settings-section">
              <h3>Your modes</h3>
              {custom.map((m) => (
                <ModeRow key={m.id} mode={m} current={m.id === current.id}>
                  <button onClick={() => setEditing(m.id)}>Edit</button>
                  <button onClick={() => copy(m)}>Copy</button>
                  <button className="danger" onClick={() => remove(m)}>Delete</button>
                </ModeRow>
              ))}
              <p className="settings-hint">
                {custom.length ? '' : 'None yet. '}Copy a mode to make your own: choose what it shows and lay out its dock. Kept in this
                browser only.
              </p>
            </section>
          </>
        )}
      </section>
    </div>
  )
}

function ModeRow({ mode, current, children }: { mode: Mode; current: boolean; children: ReactNode }) {
  return (
    <div className="settings-row">
      <span className="modes-name">
        <span className={`modes-dot ${mode.custom ? 'custom' : mode.id}`} aria-hidden="true" />
        {mode.name}
        {current && <span className="muted"> · in use</span>}
      </span>
      <span className="settings-actions">{children}</span>
    </div>
  )
}

type Drag = { kind: 'folder'; index: number } | { kind: 'item'; item: Capability }

/** One custom mode: its name, its folders and their items (by buttons, or dragged on a desktop), what's off, and the
 *  action switches */
function ModeEditor({ mode, modes, onChange }: { mode: Mode; modes: Mode[]; onChange: (mode: Mode) => void }) {
  const drag = useRef<Drag | null>(null)
  const [over, setOver] = useState<string | null>(null) // where a drop would land, for the highlight
  const folders = mode.dock.filter((s) => !isFixed(s.stack))
  const off = offItems(mode).filter(inBuild)

  const dropOn = (e: DragEvent, accept: (d: Drag) => boolean, key: string) => {
    if (!drag.current || !accept(drag.current)) return
    e.preventDefault()
    e.stopPropagation()
    setOver(key)
  }
  // Only what the target takes: anything else goes on to the target around it (a folder dragged onto an item row
  // lands on the item's folder)
  const drop = (e: DragEvent, act: (d: Drag) => void, accept: (d: Drag) => boolean = () => true) => {
    const d = drag.current
    if (!d || !accept(d)) return
    e.preventDefault()
    e.stopPropagation()
    act(d)
    drag.current = null
    setOver(null)
  }
  const start = (e: DragEvent, d: Drag) => {
    e.stopPropagation()
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', d.kind) // Firefox drags only with some data
    drag.current = d
  }
  const end = () => {
    drag.current = null
    setOver(null)
  }

  return (
    <>
      <NameField label="Name" value={mode.name} problem={(v) => nameProblem(v, modes, mode.id)} onChange={(v) => onChange(renameMode(mode, v))} />

      <section className="settings-section">
        <h3>Dock, left to right</h3>
        {mode.dock.map((folder, i) => {
          const fixed = isFixed(folder.stack)
          const items = folder.items.filter(inBuild)
          return (
            <div key={folder.stack} className={`modes-folder${over === `f${i}` ? ' over' : ''}`}
              onDragOver={(e) => dropOn(e, (d) => d.kind === 'folder' || !fixed, drag.current?.kind === 'folder' ? `f${i}` : `b${folder.stack}`)}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => drop(e, (d) => onChange(d.kind === 'folder' ? moveFolder(mode, d.index, i) : moveItem(mode, d.item, folder.stack)), (d) => d.kind === 'folder' || !fixed)}>
              <div className="modes-folder-head" draggable onDragStart={(e) => start(e, { kind: 'folder', index: i })} onDragEnd={end}>
                <span className="modes-grip" aria-hidden="true">⠿</span>
                {fixed ? <span className="modes-icon"><FolderIconView icon={stackIcon(folder)} /></span> : <IconPicker folder={folder} onPick={(icon) => onChange(setFolderIcon(mode, folder.stack, icon))} />}
                <NameField label="Folder name" bare value={stackLabel(folder)} problem={(v) => (validFolderName(v) ? null : 'A name of 1 to 30 characters')}
                  onChange={(v) => onChange(renameFolder(mode, folder.stack, v))} />
                <span className="modes-buttons">
                  <button aria-label={`Move ${stackLabel(folder)} left`} title="Earlier in the dock" disabled={i === 0} onClick={() => onChange(moveFolder(mode, i, i - 1))}>↑</button>
                  <button aria-label={`Move ${stackLabel(folder)} right`} title="Later in the dock" disabled={i === mode.dock.length - 1} onClick={() => onChange(moveFolder(mode, i, i + 1))}>↓</button>
                  {!fixed && (
                    <button aria-label={`Delete the folder ${stackLabel(folder)}`} title="Delete the folder (what it holds is turned off)"
                      onClick={() => onChange(deleteFolder(mode, folder.stack))}>✕</button>
                  )}
                </span>
              </div>
              {folder.stack === 'day' ? (
                <p className="settings-hint">The hiking day’s calendar.</p>
              ) : folder.stack === 'base' ? (
                <label className="modes-switch">
                  <input type="checkbox" checked={isOn(mode, 'relief')} onChange={(e) => onChange(setRelief(mode, e.target.checked))} />
                  Relief, besides the base maps
                </label>
              ) : items.length ? (
                <ul className={`modes-items${over === `b${folder.stack}` ? ' over' : ''}`}>
                  {items.map((c, j) => (
                    <li key={c} className={over === `i${c}` ? 'over' : ''} draggable onDragStart={(e) => start(e, { kind: 'item', item: c })} onDragEnd={end}
                      onDragOver={(e) => dropOn(e, (d) => d.kind === 'item' && d.item !== c, `i${c}`)}
                      onDrop={(e) => drop(e, (d) => d.kind === 'item' && onChange(moveItem(mode, d.item, folder.stack, folder.items.indexOf(c))), (d) => d.kind === 'item' && d.item !== c)}>
                      <span className="modes-grip" aria-hidden="true">⠿</span>
                      <ItemLabel item={c} />
                      <span className="modes-buttons">
                        <button aria-label={`Move ${itemTile(c).label} up`} disabled={j === 0} onClick={() => onChange(moveItem(mode, c, folder.stack, folder.items.indexOf(c) - 1))}>↑</button>
                        <button aria-label={`Move ${itemTile(c).label} down`} disabled={j === items.length - 1}
                          onClick={() => onChange(moveItem(mode, c, folder.stack, folder.items.indexOf(c) + 1))}>↓</button>
                        {folders.length > 1 && (
                          <select aria-label={`Move ${itemTile(c).label} to another folder`} value="" onChange={(e) => onChange(moveItem(mode, c, e.target.value))}>
                            <option value="" disabled>Move to…</option>
                            {folders.filter((f) => f.stack !== folder.stack).map((f) => <option key={f.stack} value={f.stack}>{stackLabel(f)}</option>)}
                          </select>
                        )}
                        <button aria-label={`Turn ${itemTile(c).label} off`} title="Turn off: out of the dock" onClick={() => onChange(removeItem(mode, c))}>✕</button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`settings-hint modes-empty${over === `b${folder.stack}` ? ' over' : ''}`}>Empty, so not in the dock: add or drop something here.</p>
              )}
            </div>
          )
        })}
        <button className="modes-add" onClick={() => onChange(addFolder(mode))}>+ Add folder</button>
      </section>

      <section className="settings-section"
        onDragOver={(e) => dropOn(e, (d) => d.kind === 'item', 'off')} onDragLeave={() => setOver(null)}
        onDrop={(e) => drop(e, (d) => d.kind === 'item' && onChange(removeItem(mode, d.item)), (d) => d.kind === 'item')}>
        <h3>Not in this mode</h3>
        {off.length ? (
          <ul className={`modes-items${over === 'off' ? ' over' : ''}`}>
            {off.map((c) => <OffItem key={c} item={c} mode={mode} folders={folders} onAdd={(stack) => onChange(moveItem(mode, c, stack))} />)}
          </ul>
        ) : (
          <p className={`settings-hint${over === 'off' ? ' over' : ''}`}>Everything is on. Drop an item here to turn it off.</p>
        )}
      </section>

      <section className="settings-section">
        <h3>Actions</h3>
        {ACTIONS.filter((a) => inBuild(a.id)).map((a) => (
          <label key={a.id} className="modes-switch">
            <input type="checkbox" checked={isOn(mode, a.id)} onChange={(e) => onChange(setAction(mode, a.id, e.target.checked))} />
            {a.label}
          </label>
        ))}
      </section>
    </>
  )
}

function ItemLabel({ item }: { item: Capability }) {
  const tile = itemTile(item)
  return (
    <span className="modes-item">
      <span className="modes-icon">{tile.icon}</span>
      {tile.label}
    </span>
  )
}

/** An item that's off, and where to turn it on: its usual folder, else the first */
function OffItem({ item, mode, folders, onAdd }: { item: Capability; mode: Mode; folders: DockStack[]; onAdd: (stack: string) => void }) {
  const [to, setTo] = useState(() => suggestFolder(mode, item) ?? '')
  const target = folders.some((f) => f.stack === to) ? to : folders[0]?.stack ?? ''
  return (
    <li>
      <ItemLabel item={item} />
      <span className="modes-buttons">
        {folders.length ? (
          <>
            <select aria-label={`Folder for ${itemTile(item).label}`} value={target} onChange={(e) => setTo(e.target.value)}>
              {folders.map((f) => <option key={f.stack} value={f.stack}>{stackLabel(f)}</option>)}
            </select>
            <button onClick={() => onAdd(target)}>Add</button>
          </>
        ) : (
          <span className="muted">Add a folder first</span>
        )}
      </span>
    </li>
  )
}

/** The folder's icon; a click shows the others to pick from */
function IconPicker({ folder, onPick }: { folder: DockStack; onPick: (icon: FolderIcon) => void }) {
  const [open, setOpen] = useState(false)
  const current = stackIcon(folder)
  return (
    <span className="modes-picker">
      <button className="modes-icon" aria-label={`Icon of ${stackLabel(folder)}: change`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <FolderIconView icon={current} />
      </button>
      {open && (
        <span className="modes-icons" role="radiogroup" aria-label="Folder icon">
          {PICKABLE.map((icon) => (
            <button key={icon} className="modes-icon" role="radio" aria-checked={icon === current} aria-label={icon}
              onClick={() => { onPick(icon); setOpen(false) }}>
              <FolderIconView icon={icon} />
            </button>
          ))}
        </span>
      )}
    </span>
  )
}

/** A name being typed: saved while valid, the problem shown while not; left invalid, it goes back to the saved one */
function NameField({ label, value, problem, onChange, bare }: { label: string; value: string; problem: (v: string) => string | null; onChange: (v: string) => void; bare?: boolean }) {
  const [text, setText] = useState(value)
  const error = problem(text) // the field is the source while it's open: nothing else renames
  const input = (
    <input type="text" aria-label={bare ? label : undefined} aria-invalid={!!error} value={text} maxLength={40}
      onChange={(e) => {
        setText(e.target.value)
        if (!problem(e.target.value)) onChange(e.target.value)
      }}
      onBlur={() => error && setText(value)} />
  )
  if (bare)
    return (
      <span className="modes-folder-name">
        {input}
        {error && <span className="modes-error">{error}</span>}
      </span>
    )
  return (
    <label className="settings-field modes-name-field">
      {label}
      {input}
      {error && <span className="modes-error">{error}</span>}
    </label>
  )
}
