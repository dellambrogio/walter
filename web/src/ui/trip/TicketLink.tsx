import { isPhone } from '../shared/platform'
import { SbbLogo } from './SbbLogo'

/** A search at the SBB, to buy the ticket: the SBB app on a phone, else sbb.ch. small: without a button's box */
export function TicketLink({ href, small = false }: { href: string | null; small?: boolean }) {
  if (!href) return null
  const what = isPhone() ? 'Open this search in the SBB app' : 'Open this search on sbb.ch'
  return (
    <a className={small ? 'sbb-link small' : 'link-button sbb-link'} href={href} target="_blank" rel="noreferrer" aria-label={what} title={isPhone() ? what : `${what}, to buy a ticket`}>
      <SbbLogo />
      {small ? 'Ticket ↗' : 'Tickets ↗'}
    </a>
  )
}
