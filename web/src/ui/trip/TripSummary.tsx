// The picked connections there and back in one line, for a phone's sheet in its peek (ui/shared/Sheet.tsx): read
// from the plan the panel's TripPlanner publishes (./openPlan), so no connections while it asks the timetable,
// without a start station, or for another plan. After them, the day's conditions in a few characters (weather, fog,
// snow, wind: what the panel has), for the plan's day.

import { byTransit, dayWord } from './calendar'
import { useOpenPlan } from './openPlan'
import { SbbLogo } from './SbbLogo'

const time = (iso: string) => iso.slice(11, 16) // the API sends Swiss local time

type Props = {
  planKey: string
  /** The conditions on a day ("YYYY-MM-DD": the plan's, else the hiking day, '' without one), each a few characters */
  conditions?: (day: string) => (string | null | false | undefined)[]
  day?: string // the hiking day, for the conditions while there is no plan
}

export function TripSummary({ planKey, conditions, day = '' }: Props) {
  const open = useOpenPlan(planKey)
  const plan = open?.plan ?? null
  const notes = (conditions?.(plan?.day ?? day) ?? []).filter((c): c is string => !!c)
  if (!plan && !notes.length) return null
  return (
    <span className="sheet-line sheet-trip">
      {plan && !plan.out && (byTransit(plan) ? [plan.home?.start && `from ${plan.origin}`, plan.back && `back ${time(plan.back.depart)} → ${time(plan.back.arrive)}`].filter(Boolean).join(' · ') : 'No public transport')}
      {plan?.out && (
        <>
          <SbbLogo width={18} height={11} /> {time(plan.out.depart)} → {time(plan.out.arrive)} ·{' '}
          {plan.back ? (
            <>
              <SbbLogo width={18} height={11} /> {time(plan.back.depart)} → {time(plan.back.arrive)}
            </>
          ) : (
            plan.home?.end ? `ends at ${plan.origin}` : `no way back after the ${dayWord(plan)}`
          )}
        </>
      )}
      {notes.length > 0 && `${plan ? ' · ' : ''}${notes.join(' · ')}`}
    </span>
  )
}
