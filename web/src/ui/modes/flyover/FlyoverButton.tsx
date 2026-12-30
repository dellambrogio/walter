/** A paper plane over a mountain ridge; it moves in the mini dock (modes.css) */
export const FlyoverIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path className="flyover-way" pathLength={100} d="M2 21.5l5.6-7.6 3.6 4.3 2.2-2.3 5.1 5.6" />
    <path className="flyover-arrow" d="M22 2L9.6 6.6l5 2.800 2.800 5z" fill="currentColor" strokeWidth="1" />
  </svg>
)

/** The button in a route's mini dock (R8) */
export function FlyoverButton({ onFlyover }: { onFlyover: () => void }) {
  return (
    <button type="button" className="icon-button flyover-button" onClick={onFlyover} title="Fly along the route in 3D">
      <FlyoverIcon />
      <span className="bar-label">Flyover</span>
    </button>
  )
}
