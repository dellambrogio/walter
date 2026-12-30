// The splash's progress line, a mountain skyline (index.html): the start's steps, each moving it on. It glides there and on slowly (CSS), so it
// moves while the main thread is busy too; the rest of the way is the last step's, the map's first view.

const STEPS = {
  code: 0.4, // the app's code is here
  style: 0.6, // the base map's style too: our layers go on it
  layers: 0.95, // they're on: the map draws its first view
  shown: 1,
} as const

/** Moves the line on to a step reached; nothing once the splash is gone */
export function splashReached(step: keyof typeof STEPS): void {
  const splash = document.getElementById('splash')
  if (!splash) return
  splash.dataset.step = step
  splash.style.setProperty('--progress', String(STEPS[step]))
}
