/**
 * The landscape over Welcome, two screens wide: a train on the left for the start station, a trail up to a peak on the
 * right for the hiking day. It slides along with the step. By day in the dark look too, as the map is.
 */
export function WelcomeArt({ step }: { step: number }) {
  return (
    <div className="welcome-art" aria-hidden="true">
      <svg viewBox="0 0 840 160" style={{ transform: `translateX(${step * -50}%)` }} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* the sun, clouds, the far ridge */}
        <circle cx="712" cy="36" r="17" fill="#f6c945" />
        <g fill="#fff" opacity="0.85">
          <path d="M66 40h46a9 9 0 0 0 0-18 15 15 0 0 0-28-4 11 11 0 0 0-18 22z" />
          <path d="M488 46h38a8 8 0 0 0 0-16 13 13 0 0 0-24-3 9.5 9.5 0 0 0-14 19z" />
        </g>
        <path d="M0 98l44-30 26 14 50-40 34 26 40-34 38 30 34-16 46 38 52-32 36 24 48-40 42 34 40-24 52 36 58-46 40 32 46-28 50 36 64-24v106H0z" fill="#b9cfdb" />
        {/* the near mountains, their snow */}
        <path d="M150 128l74-74 26 22 22-20 66 72z" fill="#7f9dac" />
        <path d="M224 54l-22 22 12-3 8 8 9-7 11 6 8-4zM272 56l-14 13 9 1 6 7 7-6 10 3z" fill="#fff" />
        <path d="M500 132l92-96 28 28 20-16 84 84z" fill="#7f9dac" />
        <path d="M592 36l-26 27 13-3 9 10 10-9 11 7 11-4zM640 48l-14 11 9 2 5 7 8-6 9 2z" fill="#fff" />
        {/* the hills */}
        <path d="M0 122c60-22 120-20 190-6s130 12 200-4 130-18 200-4 160 14 250-8v60H0z" fill="#8fb58a" />
        <path d="M0 140c90-12 180-8 270-4s190 6 280-2 190-10 290 2v24H0z" fill="#6f9d6e" />
        {/* the railway and its train */}
        <path d="M0 136h420" stroke="#4d5a52" strokeWidth="2.5" />
        <path d="M4 139h416" stroke="#4d5a52" strokeWidth="3" strokeDasharray="2 7" />
        <g className="welcome-train">
          <path d="M92 110h62v23H92zM158 110h62v23h-62z" fill="#d0342c" />
          <path d="M224 110h40c12 0 22 10 26 23h-66z" fill="#d0342c" />
          <path d="M92 128h198M154 122h4M220 122h4" stroke="#8a0f14" strokeWidth="3" strokeLinecap="butt" />
          <path d="M98 115h12v7H98zM114 115h12v7h-12zM130 115h12v7h-12zM164 115h12v7h-12zM180 115h12v7h-12zM196 115h12v7h-12zM230 115h12v7h-12zM246 115h12v7h-12zM264 115c6 1 10 4 13 7h-13z" fill="#fdf6e3" />
          <g fill="#2b2f33"><circle cx="102" cy="133" r="3" /><circle cx="144" cy="133" r="3" /><circle cx="168" cy="133" r="3" /><circle cx="210" cy="133" r="3" /><circle cx="234" cy="133" r="3" /><circle cx="276" cy="133" r="3" /></g>
        </g>
        {/* firs */}
        <g fill="#3f6b4a">
          <path d="M30 134l9-24 9 24zM50 136l7-19 7 19zM330 132l9-25 9 25zM350 134l7-18 7 18zM372 135l8-22 8 22zM452 136l8-22 8 22zM470 138l7-18 7 18zM768 134l9-25 9 25zM790 136l7-18 7 18z" />
        </g>
        {/* the trail up to the peak, and its yellow signpost */}
        <path d="M566 160c10-14 44-12 50-22s-34-12-30-22 32-6 30-16-24-10-22-20 6-14-2-42" stroke="#fff" strokeWidth="5" />
        <path d="M566 160c10-14 44-12 50-22s-34-12-30-22 32-6 30-16-24-10-22-20 6-14-2-42" stroke="#e0a800" strokeWidth="2.6" strokeDasharray="6 5" />
        <path d="M592 38V18" stroke="#4d5a52" strokeWidth="2" />
        <path d="M593 18h15l-4 5 4 5h-15z" fill="#d0342c" />
        <path d="M680 148v-50" stroke="#5b4a36" strokeWidth="4" />
        <path d="M676 101h34l7 6-7 6h-34zM684 116h-28l-7 6 7 6h28z" fill="#f5c400" stroke="#6b5500" strokeWidth="1.2" />
        <path d="M683 107h20M660 122h18" stroke="#2b2f33" strokeWidth="2" />
      </svg>
    </div>
  )
}
