import { useState, type ReactNode } from 'react'
import { MAX_PRESET_NAME, sameName } from '../../storage/filterPresets'
import { useDismiss } from '../shared/useDismiss'
import { PresetRows } from './PresetChip'
import type { PresetControls } from './presets'

type Props = {
  controls: PresetControls
  found: string // how many match, in words
  children: ReactNode // the filters (HikeFilters, TrailFilters)
}

/** The Filters drawer's inside: the presets in a pull-down menu, Save as preset once the filters are none of them, every filter, and at the
 *  foot, staying put, how many match and Clear */
export function FiltersDrawer({ controls, found, children }: Props) {
  const { presets, current, count, pick, clear, save, remove } = controls
  const askRemove = (id: string) => {
    const preset = presets.find((p) => p.id === id)
    if (preset && window.confirm(`Delete the preset “${preset.name}”?`)) remove(id)
  }
  return (
    <>
      <div className="drawer-scroll filter-fields">
        <section aria-label="Preset">
          <h3>Preset</h3>
          <PresetMenu presets={presets} current={current} changed={count > 0} onPick={pick} onRemove={askRemove} />
          {count > 0 && !current && <SavePreset presets={presets} onSave={save} />}
        </section>
        <section aria-label="Filters">
          <h3>Filters</h3>
          {children}
        </section>
      </div>
      <div className="drawer-foot">
        <span role="status">{found}</span>
        <button onClick={clear} disabled={!count}>
          Clear
        </button>
      </div>
    </>
  )
}

/** The pull-down menu: a button naming the preset on, the presets under it. A pick closes it; a preset deleted doesn't */
function PresetMenu({ presets, current, changed, onPick, onRemove }: { presets: PresetControls['presets']; current: string | null; changed: boolean; onPick: (id: string) => void; onRemove: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss<HTMLDivElement>(open, () => setOpen(false))
  const name = presets.find((p) => p.id === current)?.name ?? (changed ? 'None: your own filters' : 'Pick a preset')
  return (
    <div className="preset-select" ref={ref}>
      <button className="preset-select-button" aria-expanded={open} aria-haspopup="dialog" aria-label={`Preset: ${name}`} onClick={() => setOpen(!open)}>
        <span>{name}</span>
        <span className="filter-chip-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="preset-menu" role="dialog" aria-label="Filter presets">
          <PresetRows presets={presets} current={current} onRemove={onRemove}
            onPick={(id) => {
              onPick(id)
              setOpen(false)
            }} />
        </div>
      )}
    </div>
  )
}

/** "Save as preset…", then its name. A saved preset's name again replaces that one, and the button says so */
function SavePreset({ presets, onSave }: { presets: PresetControls['presets']; onSave: (name: string) => boolean }) {
  const [name, setName] = useState<string | null>(null) // null: not asked for yet
  const [failed, setFailed] = useState(false)
  if (name === null) {
    return (
      <button className="preset-save" onClick={() => setName('')}>
        Save as preset…
      </button>
    )
  }
  const taken = presets.find((p) => sameName(p.name, name))
  const walters = !!taken && !taken.saved
  return (
    <form
      className="preset-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim() && !walters) setFailed(!onSave(name)) // saved, it's the preset on: the form goes
      }}
    >
      <input className="search" autoFocus aria-label="The preset’s name" placeholder="Name, e.g. Sunday" maxLength={MAX_PRESET_NAME} enterKeyHint="done" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="preset-form-buttons">
        <button type="button" onClick={() => setName(null)}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={!name.trim() || walters} title={name.trim() ? undefined : 'Give it a name first'}>
          {taken?.saved ? 'Replace' : 'Save'}
        </button>
      </div>
      {walters && <p role="status">{taken.name} is one of Walter’s: pick another name.</p>}
      {failed && <p role="status">This browser didn’t keep it: its storage is blocked or full.</p>}
    </form>
  )
}
