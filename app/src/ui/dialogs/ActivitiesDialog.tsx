import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { GalleryIconView } from '../dock/gallery'
import { ActivityBadge } from '../activities/ActivitySwitch'
import { IconGallery } from './IconGallery'
import { itemTile } from '../dock/tiles'
import {
  addFolder, copyActivity, deleteFolder, isFixed, isOn, moveFolder, moveItem, nameProblem, offItems, removeItem, renameFolder, renameActivity,
  activityIcon, setAction, setActivityIcon, setRelief, stackLabel, suggestFolder, validFolderName, type Capability, type DockStack,
  type Activity, type SwitchAction,
} from '../activities/activities'
import { FEATURES } from '../shared/features'
import { CloseIcon } from '../shared/CloseIcon'

type Props = {
  activities: Activity[] // the built-in ones, then the visitor's own
  current: Activity
  onChange: (custom: Activity[]) => void // the visitor's own activities after an edit, a copy or a delete
  onClose: () => void
}

// What the build has: the editor offers nothing the app can't show
const inBuild = (c: Capability) => (c === 'draw' ? FEATURES.drawHike : c === 'my-hikes' ? FEATURES.myHikes : c === 'copy' ? FEATURES.myHikes && FEATURES.clone : c === 'photos' ? FEATURES.photos : true)
const ACTIONS: { id: SwitchAction; label: string }[] = [
  { id: 'copy', label: 'Clone to My Hikes, in the stage panel' },
  { id: 'photos', label: 'The stage’s photos' },
]

/** Summer, winter and your own activities: copy one to make your own, then edit its dock and what it turns on. Every
 *  change is saved and applied at once. */
export function ActivitiesDialog({ activities, current, onChange, onClose }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const custom = activities.filter((m) => m.custom)
  const activity = custom.find((m) => m.id === editing)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.icon-gallery')) return // an open gallery closes first
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const save = (next: Activity) => onChange(custom.map((m) => (m.id === next.id ? next : m)))
  const copy = (m: Activity) => {
    const made = copyActivity(m, activities)
    onChange([...custom, made])
    setEditing(made.id)
  }
  const remove = (m: Activity) => {
    if (!window.confirm(`Delete the activity “${m.name}”?`)) return
    onChange(custom.filter((c) => c.id !== m.id))
  }

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog activities" role="dialog" aria-modal="true" aria-label="Activities">
        <header>
          {activity ? (
            <button className="back" aria-label="Back to the activities" onClick={() => setEditing(null)}>‹</button>
          ) : null}
          <h2>{activity ? 'Edit activity' : 'Activities'}</h2>
          <button className="close pill" aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </header>
        {activity ? (
          <ActivityEditor key={activity.id} activity={activity} activities={activities} onChange={save} />
        ) : (
          <>
            <section className="settings-section">
              <h3>Built in</h3>
              {activities.filter((m) => !m.custom).map((m) => (
                <ActivityRow key={m.id} activity={m} current={m.id === current.id}>
                  <button onClick={() => copy(m)}>Copy</button>
                </ActivityRow>
              ))}
            </section>
            <section className="settings-section">
              <h3>Your activities</h3>
              {custom.map((m) => (
                <ActivityRow key={m.id} activity={m} current={m.id === current.id}>
                  <button onClick={() => setEditing(m.id)}>Edit</button>
                  <button onClick={() => copy(m)}>Copy</button>
                  <button className="danger" onClick={() => remove(m)}>Delete</button>
                </ActivityRow>
              ))}
              <p className="settings-hint">
                {custom.length ? '' : 'None yet. '}Copy an activity to make your own: choose what it shows and lay out its layers. Kept in this
                browser only.
              </p>
            </section>
          </>
        )}
      </section>
    </div>
  )
}

function ActivityRow({ activity, current, children }: { activity: Activity; current: boolean; children: ReactNode }) {
  return (
    <div className="settings-row">
      <span className="activities-name">
        <ActivityBadge activity={activity} />
        {activity.name}
        {current && <span className="muted"> · in use</span>}
      </span>
      <span className="settings-actions">{children}</span>
    </div>
  )
}

const ACTIVITY = ' activity' // the activity's own icon being picked (a space: never a folder's id)

type Drag = { kind: 'folder'; index: number } | { kind: 'item'; item: Capability }

/** One custom activity: its name, its folders and their items (by buttons, or dragged on a desktop), what's off, and the
 *  action switches */
function ActivityEditor({ activity, activities, onChange }: { activity: Activity; activities: Activity[]; onChange: (activity: Activity) => void }) {
  const drag = useRef<Drag | null>(null)
  const [over, setOver] = useState<string | null>(null) // where a drop would land, for the highlight
  const [picking, setPicking] = useState<string | null>(null) // whose icon is being picked: a folder's id, or ACTIVITY
  const folders = activity.dock.filter((s) => !isFixed(s.stack))
  const off = offItems(activity).filter(inBuild)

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
      <div className="activities-activity-head">
        <button className="activities-icon" aria-label="Icon of the activity: change" title="Change the icon" aria-expanded={picking === ACTIVITY}
          onClick={() => setPicking(picking === ACTIVITY ? null : ACTIVITY)}>
          <GalleryIconView icon={activityIcon(activity)} />
        </button>
        <NameField label="Name" value={activity.name} problem={(v) => nameProblem(v, activities, activity.id)} onChange={(v) => onChange(renameActivity(activity, v))} />
      </div>
      {picking === ACTIVITY && (
        <IconGallery value={activityIcon(activity)} label="the activity" onPick={(icon) => onChange(setActivityIcon(activity, icon))} onClose={() => setPicking(null)} />
      )}

      <section className="settings-section">
        <h3>Layers drawer, top to bottom</h3>
        {activity.dock.map((folder, i) => {
          const fixed = isFixed(folder.stack)
          const items = folder.items.filter(inBuild)
          return (
            <div key={folder.stack} className={`activities-folder${over === `f${i}` ? ' over' : ''}`}
              onDragOver={(e) => dropOn(e, (d) => d.kind === 'folder' || !fixed, drag.current?.kind === 'folder' ? `f${i}` : `b${folder.stack}`)}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => drop(e, (d) => onChange(d.kind === 'folder' ? moveFolder(activity, d.index, i) : moveItem(activity, d.item, folder.stack)), (d) => d.kind === 'folder' || !fixed)}>
              <div className="activities-folder-head" draggable onDragStart={(e) => start(e, { kind: 'folder', index: i })} onDragEnd={end}>
                <span className="activities-grip" aria-hidden="true">⠿</span>
                <NameField label="Folder name" bare value={stackLabel(folder)} problem={(v) => (validFolderName(v) ? null : 'A name of 1 to 30 characters')}
                  onChange={(v) => onChange(renameFolder(activity, folder.stack, v))} />
                <span className="activities-buttons">
                  <button aria-label={`Move ${stackLabel(folder)} up`} title="Higher up in the drawer" disabled={i === 0} onClick={() => onChange(moveFolder(activity, i, i - 1))}>↑</button>
                  <button aria-label={`Move ${stackLabel(folder)} down`} title="Lower down in the drawer" disabled={i === activity.dock.length - 1} onClick={() => onChange(moveFolder(activity, i, i + 1))}>↓</button>
                  {!fixed && (
                    <button className="disc inner" aria-label={`Delete the folder ${stackLabel(folder)}`} title="Delete the folder (what it holds is turned off)"
                      onClick={() => onChange(deleteFolder(activity, folder.stack))}>×</button>
                  )}
                </span>
              </div>
              {folder.stack === 'day' ? (
                <p className="settings-hint">The hiking day’s calendar, in the dock.</p>
              ) : folder.stack === 'base' ? (
                <label className="activities-switch">
                  <input type="checkbox" checked={isOn(activity, 'relief')} onChange={(e) => onChange(setRelief(activity, e.target.checked))} />
                  Relief, besides the base maps
                </label>
              ) : items.length ? (
                <ul className={`activities-items${over === `b${folder.stack}` ? ' over' : ''}`}>
                  {items.map((c, j) => (
                    <li key={c} className={over === `i${c}` ? 'over' : ''} draggable onDragStart={(e) => start(e, { kind: 'item', item: c })} onDragEnd={end}
                      onDragOver={(e) => dropOn(e, (d) => d.kind === 'item' && d.item !== c, `i${c}`)}
                      onDrop={(e) => drop(e, (d) => d.kind === 'item' && onChange(moveItem(activity, d.item, folder.stack, folder.items.indexOf(c))), (d) => d.kind === 'item' && d.item !== c)}>
                      <span className="activities-grip" aria-hidden="true">⠿</span>
                      <ItemLabel item={c} />
                      <span className="activities-buttons">
                        <button aria-label={`Move ${itemTile(c).label} up`} disabled={j === 0} onClick={() => onChange(moveItem(activity, c, folder.stack, folder.items.indexOf(c) - 1))}>↑</button>
                        <button aria-label={`Move ${itemTile(c).label} down`} disabled={j === items.length - 1}
                          onClick={() => onChange(moveItem(activity, c, folder.stack, folder.items.indexOf(c) + 1))}>↓</button>
                        {folders.length > 1 && (
                          <select aria-label={`Move ${itemTile(c).label} to another folder`} value="" onChange={(e) => onChange(moveItem(activity, c, e.target.value))}>
                            <option value="" disabled>Move to…</option>
                            {folders.filter((f) => f.stack !== folder.stack).map((f) => <option key={f.stack} value={f.stack}>{stackLabel(f)}</option>)}
                          </select>
                        )}
                        <button className="disc inner" aria-label={`Turn ${itemTile(c).label} off`} title="Turn off: out of the layers" onClick={() => onChange(removeItem(activity, c))}>×</button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`settings-hint activities-empty${over === `b${folder.stack}` ? ' over' : ''}`}>Empty, so not in the layers: add or drop something here.</p>
              )}
            </div>
          )
        })}
        <button className="activities-add" onClick={() => onChange(addFolder(activity))}>+ Add folder</button>
      </section>

      <section className="settings-section"
        onDragOver={(e) => dropOn(e, (d) => d.kind === 'item', 'off')} onDragLeave={() => setOver(null)}
        onDrop={(e) => drop(e, (d) => d.kind === 'item' && onChange(removeItem(activity, d.item)), (d) => d.kind === 'item')}>
        <h3>Not in this activity</h3>
        {off.length ? (
          <ul className={`activities-items${over === 'off' ? ' over' : ''}`}>
            {off.map((c) => <OffItem key={c} item={c} activity={activity} folders={folders} onAdd={(stack) => onChange(moveItem(activity, c, stack))} />)}
          </ul>
        ) : (
          <p className={`settings-hint${over === 'off' ? ' over' : ''}`}>Everything is on. Drop an item here to turn it off.</p>
        )}
      </section>

      <section className="settings-section">
        <h3>Actions</h3>
        {ACTIONS.filter((a) => inBuild(a.id)).map((a) => (
          <label key={a.id} className="activities-switch">
            <input type="checkbox" checked={isOn(activity, a.id)} onChange={(e) => onChange(setAction(activity, a.id, e.target.checked))} />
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
    <span className="activities-item">
      <span className="activities-icon">{tile.icon}</span>
      {tile.label}
    </span>
  )
}

/** An item that's off, and where to turn it on: its usual folder, else the first */
function OffItem({ item, activity, folders, onAdd }: { item: Capability; activity: Activity; folders: DockStack[]; onAdd: (stack: string) => void }) {
  const [to, setTo] = useState(() => suggestFolder(activity, item) ?? '')
  const target = folders.some((f) => f.stack === to) ? to : folders[0]?.stack ?? ''
  return (
    <li>
      <ItemLabel item={item} />
      <span className="activities-buttons">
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
      <span className="activities-folder-name">
        {input}
        {error && <span className="activities-error">{error}</span>}
      </span>
    )
  return (
    <label className="settings-field activities-name-field">
      {label}
      {input}
      {error && <span className="activities-error">{error}</span>}
    </label>
  )
}
