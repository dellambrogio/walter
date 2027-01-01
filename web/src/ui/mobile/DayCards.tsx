// The day in Plan's Travel, from top to bottom: the way there, the hike, the way back, a card each, the day at a glance (DayStrip) over the steps. What can be chosen
// (a connection, the lunch break, the start) opens as a sheet.

import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Bike, ChevronRight, Footprints, Snowflake } from 'lucide-react'
import type { Trip } from '../../data_providers/sbb/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { LUNCH_OPTIONS } from '../../storage/store'
import { dayName } from '../shared/dates'
import { formatHours } from '../shared/format'
import { changes, hoursBetween, rideKinds, time, tripKey } from '../trip/legs'
import { RideIcons } from '../trip/RideIcons'
import { STARTS, type DayProps, type TripWay } from '../trip/dayParts'
import { TripLegs } from '../trip/TripLegs'
import { BottomSheet } from './BottomSheet'
import { DayStrip } from './DayStrip'
import { Choice } from './MenuRows'

const inWords = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes / 60))
const lunchText = (minutes: number) => (minutes ? `${minutes} min` : 'No lunch')

const ICONS = { hike: Footprints, ride: Bike, ski: Snowflake, sledge: Snowflake }

export function DayCards({ strip, day, out, back, hike, onLunch, onStart, readyAt, hours, place }: DayProps) {
  const glance = <DayStrip {...{ day, out, back, hike, hours, place }} brief={strip !== undefined} />
  const [open, setOpen] = useState<'out' | 'back' | 'lunch' | 'start' | null>(null)
  const close = () => setOpen(null)
  const Icon = ICONS[hike.kind ?? 'hike']
  const walkThere = out.selected ? hike.start - minutesOf(out.selected.arrive, day) : 0
  const walkBack = back.selected ? readyAt - hike.end : 0
  const spare = back.selected ? minutesOf(back.selected.depart, day) - readyAt : 0
  const times = <strong className="m-times">{hhmm(hike.start)} → {hhmm(hike.end)}</strong>
  return (
    <>
      {strip === undefined ? (
        <section className="m-summary" aria-label="The day in short">
          <div><strong>{dayName(day)}</strong><strong>{out.selected ? time(out.selected.depart) : hhmm(hike.start)} – {back.selected ? time(back.selected.arrive) : hhmm(hike.end)}</strong></div>
          <div className="m-strip-slot">{glance}</div>
        </section>
      ) : strip && createPortal(glance, strip)}
      <ol className="m-cards" aria-label="The day">
        <Ride name="There" way={out} again={out.trips.length ? () => setOpen('out') : back.trips.length ? () => setOpen('back') : undefined} onOpen={() => setOpen('out')} />
        {walkThere > 0 && <Between>{walkThere} min to the start</Between>}
        <li className="m-daycard" style={{ borderLeftColor: hike.color }}>
          {onStart ? (
            <button type="button" className="m-daycard-main" aria-label={`${hike.title}, ${hhmm(hike.start)} to ${hhmm(hike.end)}: change the start`} onClick={() => setOpen('start')}>
              <Head icon={<Icon size={16} aria-hidden="true" />} name="Start" />{times}<ChevronRight size={20} aria-hidden="true" />
              <span>{hike.title} · {hike.detail}</span>
            </button>
          ) : (
            <div className="m-daycard-main"><Head icon={<Icon size={16} aria-hidden="true" />} name="On the way" />{times}<span>{hike.title} · {hike.detail}</span></div>
          )}
          <button type="button" className="m-daycard-row" onClick={() => setOpen('lunch')}>
            <span>Lunch break</span><span className="muted">{lunchText(hike.lunch.minutes)}</span><ChevronRight size={20} aria-hidden="true" />
          </button>
        </li>
        {(walkBack > 0 || spare > 0) && <Between>{[walkBack > 0 && `${walkBack} min to the stop`, spare > 0 && `${inWords(spare)} to spare`].filter(Boolean).join(' · ')}</Between>}
        {!back.none && <Ride name="Back" way={back} onOpen={() => setOpen('back')} />}
      </ol>
      {open === 'out' && <Connections title="The way there" way={out} onClose={close} />}
      {open === 'back' && <Connections title="The way back" way={back} onClose={close} />}
      {open === 'lunch' && (
        <BottomSheet title="Lunch break" onClose={close}>
          <Choice label="Lunch break" value={hike.lunch.minutes} options={LUNCH_OPTIONS.map((m) => ({ value: m, label: lunchText(m) }))}
            onPick={(m) => { close(); if (m !== hike.lunch.minutes) onLunch(m) }} />
        </BottomSheet>
      )}
      {open === 'start' && onStart && (
        <BottomSheet title="When to start" onClose={close}>
          <Choice label="When to start" value={hike.start} options={STARTS.map((m) => ({ value: m, label: hhmm(m), title: `Ends ${hhmm(m + hike.end - hike.start)}` }))}
            onPick={(m) => { close(); if (m !== hike.start) onStart(m) }} />
        </BottomSheet>
      )}
    </>
  )
}

const Head = ({ icon, name }: { icon: ReactNode; name: string }) => <span className="m-daycard-head">{icon}{name}</span>

const Between = ({ children }: { children: ReactNode }) => <li className="m-between muted">{children}</li>

const lasts = (t: Trip) => `${formatHours(hoursBetween(t.depart, t.arrive))} · ${changes(t.transfers)}`

/** The way there or back: the connection picked, another one a tap away (its ticket is in Check) */
function Ride({ name, way, again, onOpen }: { name: string; way: TripWay; again?: () => void; onOpen: () => void }) { // again: to have public transport after all
  const trip = way.selected
  if (way.none)
    return again && (
      <li className="m-daycard ride">
        <button type="button" className="m-daycard-row first" onClick={again}><span>No public transport</span><span className="muted">Change</span><ChevronRight size={20} aria-hidden="true" /></button>
      </li>
    )
  if (way.home) return <Between>{name === 'There' ? `You’re already at ${way.home}` : `You’re back at ${way.home}`}</Between>
  return trip && (
    <li className="m-daycard ride">
      <button type="button" className="m-daycard-main" aria-label={`${name}: ${time(trip.depart)} to ${time(trip.arrive)}, ${way.label}, by ${rideKinds(trip).map((k) => (k === 'SBB' ? 'train' : k)).join(', ')}: choose another connection`} onClick={onOpen}>
        <Head icon={<RideIcons trip={trip} />} name={name} />
        <strong className="m-times">{time(trip.depart)} → {time(trip.arrive)}</strong><ChevronRight size={20} aria-hidden="true" />
        <span>{way.label}</span>
        <span className="muted">{lasts(trip)}</span>
      </button>
    </li>
  )
}

/** A way's connections: the picked one with its changes, later ones at the end */
function Connections({ title, way, onClose }: { title: string; way: TripWay; onClose: () => void }) {
  const [is, setIs] = useState<'asking' | 'failed' | null>(null)
  const later = () => {
    if (!way.onLater || is === 'asking') return
    setIs('asking')
    way.onLater().then(() => setIs(null), () => setIs('failed'))
  }
  return (
    <BottomSheet title={title} onClose={onClose}>
      <p className="muted m-way">{way.label}</p>
      <ul className="m-connections">
        {way.trips.map((t) => {
          const on = !way.none && t === way.selected
          return (
            <li key={tripKey(t)} className={on ? 'on' : undefined}>
              <button type="button" aria-pressed={on} onClick={() => { onClose(); if (!on) way.onPick(t) }}>
                <strong className="m-times">{time(t.depart)} → {time(t.arrive)}</strong>
                <span className="muted">{lasts(t)}</span>
                <RideIcons trip={t} />
              </button>
              {on && <TripLegs trip={t} />}
            </li>
          )
        })}
      </ul>
      {way.onLater
        ? <button type="button" className="m-second" aria-busy={is === 'asking'} onClick={later}>{is === 'asking' ? 'Asking…' : is === 'failed' ? 'The timetable can’t be reached. Try again' : 'Later connections'}</button>
        : <p className="muted">No later ones</p>}
      <button type="button" className="m-second" aria-pressed={way.none} onClick={() => { onClose(); if (!way.none) way.onNone() }}>No public transport</button>
    </BottomSheet>
  )
}
