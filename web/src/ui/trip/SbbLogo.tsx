import { SBB_ARROWS, SBB_RED } from './sbbArrows'

/** The SBB logo: the white double arrow on red */
export const SbbLogo = ({ width = 22, height = 14 }: { width?: number; height?: number }) => (
  <svg className="sbb-logo" viewBox="0 0 80 50" width={width} height={height} aria-hidden="true">
    <rect width="80" height="50" fill={SBB_RED} />
    <path fill="#fff" d={SBB_ARROWS} />
  </svg>
)
