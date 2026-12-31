import { APP_VERSION, BUILD_COMMIT, BUILD_DATE, REPO, WHATSAPP, formatDate } from '../../storage/version'
import { BottomSheet } from '../mobile/BottomSheet'
import { FieldRow, LinkRow, Rows } from '../mobile/MenuRows'
import { AboutLogo } from './AboutLogo'

const INSPIRATION: { name: string; url?: string }[] = [
  { name: 'Lorenz Hurni', url: 'https://de.wikipedia.org/wiki/Lorenz_Hurni' },
  { name: 'Rene Sieber', url: 'https://atlasderschweiz.ch/' },
  { name: 'Raluca Nicola', url: 'https://raluca-nicola.net/' },
  { name: 'Julia Mia Stirnemann', url: 'https://www.worldmapgenerator.com/' },
  { name: 'Sandra Greulich', url: 'https://www.climbing-map.com/' },
  { name: 'Simon Willi', url: 'https://jusi-touren.ch/' },
]

/** What Walter is, who made it and, at its end, the app's version. Its data, with its own version, is in DataDialog. */
export function AboutDialog({ onClose, onBack }: { onClose: () => void; onBack?: () => void }) {
  return (
    <BottomSheet title="About" onClose={onClose} onBack={onBack}>
      <AboutLogo />
      <p className="m-by">Developed by Michele Dell'Ambrogio and Isabella Flüeler.</p>
      <Rows>
        <LinkRow name="Source code" now="GitHub" url={REPO} />
        <LinkRow name="News about Walter" now="WhatsApp" url={WHATSAPP} />
      </Rows>
      <Rows title="Thanks for the inspiration">
        {INSPIRATION.map(({ name, url }) => (url ? <LinkRow key={name} name={name} url={url} /> : <FieldRow key={name} name={name} />))}
      </Rows>
      <Rows title="Version">
        {BUILD_COMMIT
          ? <LinkRow name={APP_VERSION} sub={`built ${formatDate(new Date(BUILD_DATE))}`} now={BUILD_COMMIT} url={`${REPO}/commit/${BUILD_COMMIT}`} />
          : <FieldRow name={APP_VERSION} sub={`built ${formatDate(new Date(BUILD_DATE))}`} />}
      </Rows>
    </BottomSheet>
  )
}
