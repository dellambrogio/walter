// The rows of the menu and of the pages it opens: a name, what it is now, and where it leads

import { Check, ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export const Rows = ({ title, children }: { title?: string; children: ReactNode }) => (
  <>
    {title && <h3 className="m-rows-title">{title}</h3>}
    <ul className="m-menu">{children}</ul>
  </>
)

type Row = { Icon?: LucideIcon; name: string; sub?: ReactNode; now?: ReactNode }

const Inside = ({ Icon, name, sub, now }: Row) => (
  <>
    {Icon && <Icon size={22} aria-hidden="true" />}
    <span className="m-row-name">{name}{sub && <small>{sub}</small>}</span>
    {now && <span className="m-row-now">{now}</span>}
  </>
)

/** Opens a page, or does something (then without the ›) */
export const Row = ({ onClick, does, danger, ...row }: Row & { onClick: () => void; does?: boolean; danger?: boolean }) => (
  <li className={row.Icon && 'icon'}>
    <button type="button" className={danger ? 'm-danger' : undefined} onClick={onClick}><Inside {...row} />{!does && <ChevronRight size={18} aria-hidden="true" />}</button>
  </li>
)

export const LinkRow = ({ url, onClick, ...row }: Row & { url: string; onClick?: () => void }) => (
  <li className={row.Icon && 'icon'}>
    <a href={url} target="_blank" rel="noreferrer" onClick={onClick}><Inside {...row} /><b aria-hidden="true">↗</b></a>
  </li>
)

/** Something to read, or with a field of its own at its end */
export const FieldRow = ({ field, ...row }: Row & { field?: ReactNode }) => (
  <li>{field ? <label><Inside {...row} />{field}</label> : <div><Inside {...row} /></div>}</li>
)

export type Option<T> = { value: T; label: string; title?: string }

/** One of a few, a row each, the chosen one ticked */
export function Choice<T>({ label, value, options, onPick }: { label: string; value: T; options: Option<T>[]; onPick: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="m-menu">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} onClick={() => onPick(o.value)}>
          <span className="m-row-name">{o.label}{o.title && <small>{o.title}</small>}</span>
          {o.value === value && <Check size={20} aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}
