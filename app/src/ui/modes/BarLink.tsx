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
/** Four corners outwards: the image at its full size */
export const FullSizeIcon = () => <Glyph><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></Glyph>
/** A picture between the edges of two more: the webcams one after the other */
export const CarouselIcon = () => <Glyph><rect x="7" y="5" width="10" height="14" rx="1.5" /><path d="M3 8v8M21 8v8" /></Glyph>
/** A camera: its own page */
export const CameraIcon = () => <Glyph><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3" /></Glyph>
/** An open book: Wikipedia */
export const BookIcon = () => <Glyph><path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14" /></Glyph>
/** A globe: a website */
export const GlobeIcon = () => <Glyph><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18c-5-5-5-13 0-18" /></Glyph>
/** A folded map: OpenStreetMap */
export const MapIcon = () => <Glyph><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" /></Glyph>
