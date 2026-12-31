// A hike opened: on a phone a card over the map, in a wide window the whole of it in the column, with what it is, and Plan this hike. What the day brings (weather, trains, snow) is in
// the Plan; only what's closed is here too, today's.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { StageDetail } from '../../data_providers/swissmobility/api'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { TrailStatus } from '../route/RoutePanel'
import { Closed } from '../route/DayWarning'
import { closureReasons } from '../route/dayCheck'
import { useClosuresOnWay } from '../route/closedWay'
import { useStageInfo } from '../route/useStageInfo'
import { ElevationProfile } from '../sections/ElevationProfile'
import { ShareIcon } from '../route/toolbarIcons'
import { shareLink } from '../../sharing/share'
import { hikeLink } from './hikeLink'
import { FlyoverIcon } from '../modes/flyover/FlyoverButton'
import { StarIcon } from '../shared/StarIcon'
import { SwapButton } from './SwapButton'
import { CheckIcon } from '../shared/CheckIcon'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { useHandle } from '../shared/useHandle'
import { todayIso } from '../shared/dates'
import { formatHours } from '../shared/format'
import { useWide } from '../shared/useWide'
import { levelColor, levelLabel, WINTER } from '../shared/levels'

type Props = {
  stage: StageDetail | null // null while loading
  error: string | null
  planned: boolean // it's the one being planned
  onPlan: () => void
  saved: boolean
  onSave: (on: boolean) => void
  done: boolean // marked as hiked
  onDone: (on: boolean) => void
  onProfilePoint: (point: LonLat | null) => void
  onSwap: () => void // from its end to its start, or back
  onFlyover?: () => void // fly along it in 3D; no button without it
  onClose: () => void
}

export function HikeCard({ stage, error, planned, onPlan, saved, onSave, done, onDone, onSwap, onFlyover, onClose, ...more }: Props) {
  const [openFor, setOpenFor] = useState<string | null>(null) // the hike whose card is whole
  const wide = useWide() // no smaller card: the map is beside it
  const open = !!stage && (wide || openFor === stage.id)
  const ref = useRef<HTMLElement>(null)
  // How much of the map it covers, for what the map is moved to show (MapView's fitPadding)
  useEffect(() => {
    const card = ref.current
    if (!card || open || !stage) return
    const root = document.documentElement
    const set = () => root.style.setProperty('--sheet-peek', `${card.offsetHeight}px`)
    const observer = new ResizeObserver(set)
    set()
    observer.observe(card)
    return () => observer.disconnect()
  }, [open, stage])
  useEffect(() => () => void document.documentElement.style.removeProperty('--sheet-peek'), [])
  const loop = !!stage && stage.from_name === stage.to_name
  const title = stage && (loop ? stage.route.name : `${stage.from_name} → ${stage.to_name}`)
  const words = title?.split(' ')
  const toggle = () => setOpenFor(open ? null : (stage?.id ?? null))
  const swipe = useHandle({ what: '.m-card', onDown: (far) => (open && !far ? toggle() : onClose()), onUp: () => stage && !open && toggle() })
  const drag = wide ? {} : swipe
  const tick = done && <span className="m-done" role="img" aria-label="Hiked"><CheckIcon filled size={18} /></span>
  return (
    <aside className={`m-card${open ? ' open' : ''}`} aria-live="polite" ref={ref}>
      <div className="m-card-head m-drag" {...drag}>
        {!wide && <Handle label={open ? 'Show less' : 'Show more'} expanded={open} disabled={!stage} onTap={toggle} />}
        <p className="muted">
          {stage && <><span className="swatch" style={{ background: levelColor(stage.route.level) }} /> {WINTER.includes(stage.route.level) ? `${levelLabel(stage.route.level)} · ` : ''}{loop ? `Round trip from ${stage.from_name}` : stage.route.name}{stage.nr > 0 && stage.route.stage_count > 1 && `, stage ${stage.nr} of ${stage.route.stage_count}`}</>}
        </p>
        <button type="button" className="close pill" aria-label="Close" onClick={onClose}><CloseIcon /></button>
      </div>
      {!stage && <p className="m-empty" role="status">{error ? `The hike couldn’t be loaded (${error}).` : 'Loading…'}</p>}
      {stage && (
        <>
          <div className="m-title m-drag" {...drag}>
            {/* the tick stays on the last word's line */}
            <h2>{words?.slice(0, -1).join(' ')} <span className="m-last">{words?.at(-1)}{tick}</span></h2>
            <SwapButton stage={stage} onSwap={onSwap} />
          </div>
          <dl className="m-facts">
            <div><dt>walking</dt><dd>{formatHours(stage.time_h)}</dd></div>
            <div><dt>long</dt><dd>{stage.km} km</dd></div>
            <div><dt>up</dt><dd>{stage.ascent.toLocaleString('de-CH')} m</dd></div>
            <div><dt>down</dt><dd>{stage.descent.toLocaleString('de-CH')} m</dd></div>
          </dl>
          <div className="m-lead">
            <button type="button" className="m-main" onClick={onPlan}>{planned ? 'Back to the plan' : 'Plan this hike'}</button>
            {!open && <button type="button" className="m-second" aria-label="More about this hike" onClick={toggle}>Details</button>}
          </div>
          <div className="m-grid">
            <button type="button" className="m-second" aria-pressed={saved} onClick={() => onSave(!saved)}><StarIcon filled={saved} size={18} />{saved ? 'Favourite' : 'Add to favourites'}</button>
            <Share key={stage.id} stage={stage} title={title ?? ''} />
            {open && <button type="button" className="m-second" aria-pressed={done} onClick={() => onDone(!done)}><CheckIcon filled={done} size={18} />{done ? 'Hiked' : 'Mark as hiked'}</button>}
            {open && onFlyover && <button type="button" className="m-second" onClick={onFlyover}><FlyoverIcon />Fly along it</button>}
          </div>
          {open && <More stage={stage} {...more} />}
        </>
      )}
    </aside>
  )
}

function Share({ stage, title }: { stage: StageDetail; title: string }) {
  const [note, setNote] = useState<string | null>(null)
  const { km, time_h, ascent, descent } = stage
  const share = async () => {
    const type = WINTER.includes(stage.route.level) ? levelLabel(stage.route.level) : null
    const done = await shareLink(`${title} · Walter`, hikeLink(stage, window.location.href), { title, type, km, time_h, ascent, descent })
    if (done === 'shared') return
    setNote(done === 'copied' ? 'Link copied' : 'Couldn’t copy')
    window.setTimeout(() => setNote(null), 2000)
  }
  return (
    <button type="button" className="m-second" aria-label={note ? undefined : 'Share this hike'} onClick={share}>
      <ShareIcon /><span role="status">{note ?? 'Share'}</span>
    </button>
  )
}

function More({ stage, onProfilePoint }: Pick<Props, 'onProfilePoint'> & { stage: StageDetail }) {
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const info = useStageInfo(stage.id)
  const onSnow = WINTER.includes(stage.route.level)
  const closures = useClosuresOnWay(line, todayIso())
  const closed = Array.isArray(closures) ? closureReasons(closures, onSnow) : []
  return (
    <>
      {onSnow && stage.route.number && <TrailStatus key={stage.route.nr} land={stage.route.level === 'snowshoe' ? 'snowshoe' : 'winterhiking'} number={stage.route.number} />}
      {closed.length > 0 && (
        <div className={`day-warning${closed.some((c) => c.bad) ? ' bad' : ''}`} role="note">
          <p className="day-warning-title">On the way today</p>
          <ul>{closed.map((c) => <li key={c.text}><Closed reason={c} /></li>)}</ul>
        </div>
      )}
      <section>
        <h3>Profile</h3>
        <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color={levelColor(stage.route.level)} line={line} onPoint={onProfilePoint} legs={stage.legs} />
      </section>
      {info?.text && (
        <section>
          <h3>The way</h3>
          <p>{info.text}</p>
          <p className="muted">Text: SchweizMobil</p>
        </section>
      )}
      <section>
        <h3>Good to know</h3>
        <dl className="m-known">
          <div><dt>Technique</dt><dd>{stage.technique}</dd></div>
          <div><dt>Fitness</dt><dd>{stage.fitness}</dd></div>
          <div><dt>Closures</dt><dd>{closures === null ? 'checking…' : closures === 'failed' ? 'couldn’t be checked' : closed.length ? 'see above' : 'none known today'}</dd></div>
        </dl>
      </section>
      {(stage.url || info?.url) && (
        <div className="m-grid m-links">
          {stage.url && <a className="m-second" href={stage.url} target="_blank" rel="noreferrer"><img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />SchweizMobil ↗</a>}
          {info?.url && <a className="m-second" href={info.url} target="_blank" rel="noreferrer">MySwitzerland ↗</a>}
        </div>
      )}
    </>
  )
}
