// The stage panel's toolbar icons: line drawings in the text colour (currentColor), 18 px

import { StarIcon } from '../shared/StarIcon'

const Line = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

/** Favourite: the star, gold when on (shared/StarIcon) */
export const FavouriteIcon = ({ on }: { on: boolean }) => <StarIcon filled={on} size={18} />

/** Share: an arrow up out of a box */
export const ShareIcon = () => (
  <Line>
    <path d="M8 10V2M5 4.5 8 1.5l3 3M5.5 7H4v7.5h8V7h-1.5" />
  </Line>
)

/** Clone to My Hikes: two sheets, one over the other */
export const CloneIcon = () => (
  <Line>
    <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5" />
    <path d="M10.5 3.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v6.5a1 1 0 0 0 1 1h.5" />
  </Line>
)

/** A calendar page, as the dock's, without its colours: the day of the month on it, or a grid before there's one */
export const CalendarPageIcon = ({ day }: { day: string }) => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
    <rect x="1.7" y="1.7" width="12.6" height="12.6" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M1.7 4.2a2.5 2.5 0 0 1 2.5-2.5h7.6a2.5 2.5 0 0 1 2.5 2.5v1.3H1.7z" fill="currentColor" />
    {day ? (
      <text x="8" y="12.6" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" fontFamily="system-ui, sans-serif">
        {new Date(`${day}T12:00`).getDate()}
      </text>
    ) : (
      <path d="M4.5 8.5h1M7.5 8.5h1M10.5 8.5h1M4.5 11h1M7.5 11h1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    )}
  </svg>
)

/** The SchweizMobil mark (its star in a square, as public/icons/schweizmobil.svg), without its red */
export const SchweizMobilIcon = () => (
  <svg viewBox="0 0 59 60" width="18" height="18" aria-hidden="true">
    <rect x="2.5" y="2.5" width="54" height="55" rx="8" fill="none" stroke="currentColor" strokeWidth="5" />
    <path
      fill="currentColor"
      d="M23.58 8.45h11.84v13.64l12.57-4.14 3.78 11.56-12.84 4.15 7.95 11.19-9.53 7.05-7.85-10.81L21.27 52l-9.05-7.24 7.76-11.1-12.76-4.15 3.8-11.56 12.56 4.14V8.45z"
    />
  </svg>
)
