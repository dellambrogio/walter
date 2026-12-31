// Walter's menu: the logo at the top left, and a sheet from the bottom (in a wide window under the logo) with what isn't for a hike. First what's chosen, with what it is now

import { CodeXml, Database, Footprints, Info, Megaphone, MessageSquare, Settings } from 'lucide-react'
import { WHATSAPP } from '../../storage/version'
import { BottomSheet } from './BottomSheet'
import { LinkRow, Row, Rows } from './MenuRows'

type Props = {
  open: boolean
  onOpen: (open: boolean) => void
  onPage: (page: MenuPage) => void
  activityName: string
  originName: string | null
  onActivity: () => void
}

/** What it opens: each a sheet of its own, with ‹ back to the menu */
export type MenuPage = 'settings' | 'feedback' | 'about' | 'data' | 'developer'

export function AppMenu({ open, onOpen, onPage, activityName, originName, onActivity }: Props) {
  const to = (page: MenuPage) => () => onPage(page)
  return (
    <>
      <button type="button" className="app-menu-button" aria-label="Walter: the menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => onOpen(true)}>
        <span className="app-menu-brand">
          Walter
          <svg className="app-menu-tick" viewBox="0 0 12 12" width="7" height="7" aria-hidden="true">
            <line x1="6" y1="0" x2="6" y2="12" />
            <line x1="0" y1="6" x2="12" y2="6" />
          </svg>
        </span>
      </button>
      {open && (
        <BottomSheet title="Menu" at="menu" onClose={() => onOpen(false)}>
          <Rows>
            <Row Icon={Footprints} name="Activity" now={activityName} onClick={() => { onOpen(false); onActivity() }} />
            <Row Icon={Settings} name="Settings" now={originName && `from ${originName}`} onClick={to('settings')} />
          </Rows>
          <Rows>
            <Row Icon={MessageSquare} name="Send feedback" onClick={to('feedback')} />
            <LinkRow Icon={Megaphone} name="News on WhatsApp" url={WHATSAPP} onClick={() => onOpen(false)} />
          </Rows>
          <Rows>
            <Row Icon={Info} name="About" onClick={to('about')} />
            <Row Icon={Database} name="Data" onClick={to('data')} />
            <Row Icon={CodeXml} name="Developer" onClick={to('developer')} />
          </Rows>
        </BottomSheet>
      )}
    </>
  )
}
