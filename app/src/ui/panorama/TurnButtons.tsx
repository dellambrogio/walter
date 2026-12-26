/** ‹ › on a picture: the panorama turned, or a viewpoint's photos one after the other */
export function TurnButtons({ labels: [left, right], onTurn }: { labels: [string, string]; onTurn: (by: 1 | -1) => void }) {
  return (
    <div className="panorama-turn">
      <button type="button" className="panorama-glass" onClick={() => onTurn(-1)} aria-label={left} title={left}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
      </button>
      <button type="button" className="panorama-glass" onClick={() => onTurn(1)} aria-label={right} title={right}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
      </button>
    </div>
  )
}
