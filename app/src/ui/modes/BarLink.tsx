// A link in a panel's mini dock (a webcam's, a place's): its icon with its text below, like the mini dock's buttons;
// it opens in a new tab.

import type { ReactNode } from 'react'

export function BarLink({ href, text, title, icon }: { href: string; text: string; title: string; icon: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={title}>
      {icon}
      <span className="bar-label">{text} ↗</span>
    </a>
  )
}

/** In the line and size of the mini dock's other icons */
const Glyph = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
/** Four corners outwards: full screen */
export const FullSizeIcon = () => <Glyph><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></Glyph>
/** A camera: its own page */
export const CameraIcon = () => <Glyph><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3" /></Glyph>
/** A globe: a website */
export const GlobeIcon = () => <Glyph><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18c-5-5-5-13 0-18" /></Glyph>
/** Two pictures, one over the other: photos */
export const PhotosIcon = () => <Glyph><rect x="3" y="7" width="14" height="13" rx="2" /><path d="M7 3.5h12a2 2 0 0 1 2 2V16M3.5 17l4-4 3 3 2-2 4 4" /></Glyph>
