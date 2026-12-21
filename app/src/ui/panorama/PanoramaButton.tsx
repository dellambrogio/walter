// The Panorama button in a route's mini dock (a stage's, a trail's, one of My Hikes'): pick a point on the map and
// the view from there opens; pressed again, it closes.

/** A window onto mountains, in the line and colour of the mini dock's other icons */
export const PanoramaIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M4 19l5-6.5 3.5 4 2.5-2.5 5 5" />
    <circle cx="16.5" cy="8" r="1.5" />
  </svg>
)

export function PanoramaButton({ open, onPanorama }: { open: boolean; onPanorama: () => void }) {
  const label = open ? 'Close panorama' : 'Panorama: the view from a point on the map'
  return (
    <button type="button" className="icon-button" onClick={onPanorama} aria-pressed={open} aria-label={label} title={open ? 'Close panorama' : 'Panorama'}>
      <PanoramaIcon />
      <span className="bar-label">Panorama</span>
    </button>
  )
}
