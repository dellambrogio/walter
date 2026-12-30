import { useState, type ReactNode } from 'react'

/** A panel section with a title that folds its content away. `extra` sits on the title row and does not toggle. */
export function Section({
  title,
  extra,
  className,
  defaultOpen = true,
  children,
}: {
  title: ReactNode
  extra?: ReactNode
  className?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={['fold', open ? 'open' : '', className].filter(Boolean).join(' ')}>
      <h3 className="fold-head">
        <button type="button" className="fold-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="fold-chevron" aria-hidden>
            ▸
          </span>
          {title}
        </button>
        {extra}
      </h3>
      {open && children}
    </section>
  )
}
