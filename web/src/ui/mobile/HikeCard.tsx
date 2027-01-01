// A hike opened: on a phone a card over the map, in a wide window the whole of it in the column, with what it is, and the button on to its Plan. What the day brings (weather, trains, snow) is in
// the Plan; only what's closed is here too, today's.

import { useMemo } from 'react'
import type { StageDetail } from '../../data_providers/swissmobility/api'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { TrailStatus } from '../route/RoutePanel'
import { ClosedToday } from './ClosedToday'
import { useClosedToday } from './useClosedToday'
import { useStageInfo } from '../route/useStageInfo'
import { ElevationProfile } from '../sections/ElevationProfile'
import { hikeLink } from './hikeLink'
import { FlyoverIcon } from '../modes/flyover/FlyoverButton'
import { SwapButton } from './SwapButton'
import { pictureFigures } from '../../sharing/share'
import { hikeWay, wayPicture } from '../../selection/plannedWay'
import { nextLabel } from '../../selection/useSelectedHike'
import { Done, Favourite, Known, Share, WayCard } from './WayCard'
import { formatHours } from '../shared/format'
import { levelColor, levelLabel, WINTER } from '../shared/levels'

type Props = {
  stage: StageDetail | null // null while loading
  error: string | null
  day: string // the selected one, '' without: for what the button to the Plan says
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

export function HikeCard({ stage, error, day, onPlan, saved, onSave, done, onDone, onSwap, onFlyover, onClose, onProfilePoint }: Props) {
  const loop = !!stage && stage.from_name === stage.to_name
  const title = stage && (loop ? stage.route.name : `${stage.from_name} → ${stage.to_name}`)
  const type = stage && WINTER.includes(stage.route.level) ? levelLabel(stage.route.level) : null
  return (
    <WayCard id={stage?.id ?? null} what="hike" title={title} done={done ? 'Hiked' : undefined} onClose={onClose}
      line={stage && <><span className="swatch" style={{ background: levelColor(stage.route.level) }} /> {type && `${type} · `}{loop ? `Round trip from ${stage.from_name}` : stage.route.name}{stage.nr > 0 && stage.route.stage_count > 1 && `, stage ${stage.nr} of ${stage.route.stage_count}`}</>}
      says={<p className="m-empty" role="status">{error ? `The hike couldn’t be loaded (${error}).` : 'Loading…'}</p>}
      beside={stage && <SwapButton stage={stage} onSwap={onSwap} />}
      facts={stage ? [['walking', formatHours(stage.time_h)], ['long', `${stage.km} km`], ['up', `${stage.ascent.toLocaleString('de-CH')} m`], ['down', `${stage.descent.toLocaleString('de-CH')} m`]] : []}
      main={{ label: nextLabel(day), onClick: onPlan }}
      buttons={(open) => stage && (
        <>
          {onFlyover && <button type="button" className="m-second" onClick={onFlyover}><FlyoverIcon key={stage.id} />Fly along it</button>}
          <Share key={stage.id} what="hike" url={() => hikeLink(stage, window.location.href)} {...shared(stage, title ?? '', type)} />
          {open && <Done on={done} word="Hiked" onChange={onDone} />}
          {(open || !onFlyover) && <Favourite on={saved} onChange={onSave} />}
        </>
      )}>
      {stage && <More stage={stage} onProfilePoint={onProfilePoint} />}
    </WayCard>
  )
}

function shared(stage: StageDetail, title: string, type: string | null) {
  const info = { title, type, km: stage.km, time_h: stage.time_h, ascent: stage.ascent, descent: stage.descent }
  return { info, picture: () => ({ ...wayPicture(hikeWay(stage)), ...pictureFigures(info) }) }
}

function More({ stage, onProfilePoint }: Pick<Props, 'onProfilePoint'> & { stage: StageDetail }) {
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const info = useStageInfo(stage.id)
  const onSnow = WINTER.includes(stage.route.level)
  const { closed, says } = useClosedToday(line, onSnow)
  return (
    <>
      {onSnow && stage.route.number && <TrailStatus key={stage.route.nr} land={stage.route.level === 'snowshoe' ? 'snowshoe' : 'winterhiking'} number={stage.route.number} />}
      <ClosedToday closed={closed} />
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
      <Known rows={[
        ['Technique', stage.technique],
        ['Fitness', stage.fitness],
        ['Closures', says],
      ]} />
      {(stage.url || info?.url) && (
        <div className="m-grid m-links">
          {stage.url && <a className="m-second" href={stage.url} target="_blank" rel="noreferrer"><img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />SchweizMobil ↗</a>}
          {info?.url && <a className="m-second" href={info.url} target="_blank" rel="noreferrer">MySwitzerland ↗</a>}
        </div>
      )}
    </>
  )
}
