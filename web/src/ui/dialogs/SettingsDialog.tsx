import { useState } from 'react'
import type { CalendarApp, Origin, Theme } from '../../storage/store'
import { loadCalendar, loadLunch, loadTheme, loadWeekday, LUNCH_OPTIONS, saveCalendar, saveLunch, saveNoTransit, saveOrigin, saveTheme } from '../../storage/store'
import { BottomSheet } from '../mobile/BottomSheet'
import { Choice, FieldRow, Row, Rows, type Option } from '../mobile/MenuRows'
import { WEEKDAYS } from '../shared/dates'
import { useNoTransit } from '../trip/useNoTransit'
import { StationField } from './settingsFields'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one, or to tomorrow)
  onClose: () => void
  onBack?: () => void // to the menu, when opened from it
}

const TRANSIT: Option<boolean>[] = [
  { value: false, label: 'Public transport', title: 'Trains and buses there and back, from your start station' },
  { value: true, label: 'No public transport', title: 'Only the hike in the plan: you choose when it starts' },
]
const DAYS: Option<number | null>[] = [{ value: null, label: 'None', title: 'The calendar starts on tomorrow' }, ...WEEKDAYS.map((w) => ({ value: w.day, label: w.name }))]
const lunchText = (min: number) => (min ? `${min} min` : 'None')
const LUNCH: Option<number>[] = LUNCH_OPTIONS.map((m) => ({ value: m, label: lunchText(m) }))
const CALENDARS: Option<CalendarApp>[] = [
  { value: 'google', label: 'Google', title: 'Its page in a new tab, the Calendar app on Android' },
  { value: 'apple', label: 'Apple', title: 'A calendar file (.ics); most calendar apps open it' },
  { value: 'microsoft', label: 'Microsoft', title: 'Outlook on the web, in a new tab' },
]
const THEMES: Option<Theme>[] = [
  { value: 'system', label: 'As your device' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'White' },
]
const nameOf = <T,>(options: Option<T>[], value: T) => options.find((o) => o.value === value)?.label

const PAGES = { station: 'Start station', transit: 'Getting there', day: 'Usual day', lunch: 'Lunch break', calendar: 'Calendar', theme: 'Appearance' }

/** What's set, a row each; a row opens its choice, and picking one comes back. Kept in this browser only: its export and Reset are in DataDialog */
export function SettingsDialog({ origin, onOrigin, onWeekday, onClose, onBack }: Props) {
  const [page, setPage] = useState<keyof typeof PAGES | null>(null)
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const [calendar, setCalendar] = useState(loadCalendar)
  const [theme, setTheme] = useState(loadTheme)
  const noTransit = useNoTransit()

  const choose = (next: Origin | null) => {
    saveOrigin(next)
    onOrigin(next)
  }
  const back = () => setPage(null)
  /** Saves it, shows it, and is back at the list */
  const picks = <T,>(...then: ((value: T) => void)[]) => (value: T) => {
    then.forEach((f) => f(value))
    back()
  }

  if (page) {
    return (
      <BottomSheet key={page} title={PAGES[page]} tall={page === 'station'} onClose={onClose} onBack={back} depth={onBack ? 3 : 2}>
        {page === 'station' && (
          <div className="m-station">
            <StationField origin={origin} onOrigin={(next) => { choose(next); if (next) back() }} />
            <p className="settings-hint">{noTransit ? 'For the hikes near you.' : 'For the hikes near you and the trains there and back.'}</p>
          </div>
        )}
        {page === 'transit' && <Choice label={PAGES.transit} value={noTransit} options={TRANSIT} onPick={picks(saveNoTransit)} />}
        {page === 'day' && <Choice label={PAGES.day} value={weekday} options={DAYS} onPick={picks(setWeekday, onWeekday)} />}
        {page === 'lunch' && <Choice label={PAGES.lunch} value={lunch} options={LUNCH} onPick={picks<number>(saveLunch, setLunch)} />}
        {page === 'calendar' && <Choice label={PAGES.calendar} value={calendar} options={CALENDARS} onPick={picks<CalendarApp>(saveCalendar, setCalendar)} />}
        {page === 'theme' && <Choice label={PAGES.theme} value={theme} options={THEMES} onPick={picks(saveTheme, setTheme)} />}
      </BottomSheet>
    )
  }
  return (
    <BottomSheet key="settings" title="Settings" onClose={onClose} onBack={onBack}>
      <Rows title="Getting there">
        <Row name="Start station" now={origin?.name ?? 'none'} onClick={() => setPage('station')} />
        <Row name="With" now={nameOf(TRANSIT, noTransit)} onClick={() => setPage('transit')} />
        {origin && !noTransit && (
          <FieldRow name="Leaving at" field={<input type="time" value={origin.departure ?? '08:00'} onChange={(e) => e.target.value && choose({ ...origin, departure: e.target.value })} />} />
        )}
      </Rows>
      <Rows title="Hiking day">
        <Row name="Usual day" now={nameOf(DAYS, weekday)} onClick={() => setPage('day')} />
        <Row name="Lunch break" now={lunchText(lunch)} onClick={() => setPage('lunch')} />
        <Row name="Calendar" now={nameOf(CALENDARS, calendar)} onClick={() => setPage('calendar')} />
      </Rows>
      <Rows title="Walter">
        <Row name="Appearance" now={nameOf(THEMES, theme)} onClick={() => setPage('theme')} />
      </Rows>
    </BottomSheet>
  )
}
