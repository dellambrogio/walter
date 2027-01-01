import { APP_VERSION, BUILD_COMMIT, REPO } from '../../storage/version'
import { BottomSheet } from '../mobile/BottomSheet'
import { FieldRow, LinkRow, Rows } from '../mobile/MenuRows'

/** The source in small: a few lines of code, as bars in an editor's colours. Dark in both looks */
const CODE: [x: number, width: number, colour: string][][] = [
  [[0, 22, '#e2696c'], [26, 34, '#f0efec'], [64, 10, '#8b8a85']],
  [[10, 18, '#e2696c'], [32, 26, '#7db7ea'], [62, 30, '#a5cf8a']],
  [[10, 30, '#f2c14e'], [44, 20, '#f0efec']],
  [[20, 24, '#7db7ea'], [48, 38, '#a5cf8a']],
  [[20, 40, '#f0efec'], [64, 16, '#f2c14e']],
  [[10, 14, '#8b8a85']],
  [[0, 8, '#8b8a85']],
]
const CodeArt = () => (
  <svg className="dev-art" viewBox="0 0 180 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="180" height="100" fill="#22252b" />
    {CODE.map((bars, line) => (
      <g key={line} transform={`translate(0 ${14 + line * 11})`}>
        <rect x="32" width="5" height="4" rx="2" fill="#4a4e57" />
        {bars.map(([x, width, colour]) => <rect key={x} x={48 + x} width={width} height="4" rx="2" fill={colour} />)}
      </g>
    ))}
  </svg>
)

/** For who works on Walter, or is curious how it's made: its source code, and the pages that show its elements (main.tsx), each in a new tab as the # is read only when the page loads */
export function DeveloperDialog({ onClose, onBack }: { onClose: () => void; onBack?: () => void }) {
  return (
    <BottomSheet title="Developer" onClose={onClose} onBack={onBack}>
      <CodeArt />
      <p className="m-by">How Walter is made, for who works on it or is curious.</p>
      <Rows>
        <LinkRow name="User interface" sub="Every card, sheet and button, live" url={`${import.meta.env.BASE_URL}#ui`} />
        <LinkRow name="Cartography" sub="Every symbol, line and area on the map" url={`${import.meta.env.BASE_URL}#cartography`} />
        <LinkRow name="Source code" sub="The app and its data scripts" now="GitHub" url={REPO} />
        {BUILD_COMMIT ? <LinkRow name="Version" now={`${APP_VERSION} · ${BUILD_COMMIT}`} url={`${REPO}/commit/${BUILD_COMMIT}`} /> : <FieldRow name="Version" now={APP_VERSION} />}
      </Rows>
    </BottomSheet>
  )
}
