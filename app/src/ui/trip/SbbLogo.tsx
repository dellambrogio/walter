/** The SBB logo: the white double arrow on red */
export const SbbLogo = ({ width = 22, height = 14 }: { width?: number; height?: number }) => (
  <svg className="sbb-logo" viewBox="0 0 80 50" width={width} height={height} aria-hidden="true">
    <rect width="80" height="50" fill="#eb0000" />
    <path fill="#fff" d="M37 8.5h6V22h19.5L49 8.5h8.5L74 25 57.5 41.5H49L62.5 28H43v13.5h-6V28H17.5L31 41.5h-8.5L6 25 22.5 8.5H31L17.5 22H37z" />
  </svg>
)
