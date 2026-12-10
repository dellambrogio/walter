// The app's modes (spec R1): one at a time, derived from App's state, and what each one allows.
//
// Navigation is the default: browsing, filtering, opening stages, trails and hikes (Look at is one of its tools).
// Edit is drawing a hike: a new one (Draw) or a saved one (its pencil). Preview plays an opened route's day.

export type Mode = 'navigation' | 'edit' | 'preview'

/** The mode App's state is in: a preview playing wins over a hike being drawn */
export function modeOf(state: { previewing: boolean; drawing: boolean }): Mode {
  if (state.previewing) return 'preview'
  if (state.drawing) return 'edit'
  return 'navigation'
}

export type Allowed = {
  /** A click on the map opens what's under it (a stage, a webcam, a place…) */
  mapClicks: boolean
  /** Draw (a new hike) can be started from the dock */
  draw: boolean
  /** Look at can be started from the dock */
  lookAt: boolean
  /** A route's panel offers Preview */
  preview: boolean
}

const ALLOWED: Record<Mode, Allowed> = {
  navigation: { mapClicks: true, draw: true, lookAt: true, preview: true },
  // Draw's tile leaves the drawing, so it stays on; Look at and Preview wait until the hike is done (R7)
  edit: { mapClicks: true, draw: true, lookAt: false, preview: false },
  // The preview owns the map: nothing opens from it, nothing else starts (R18)
  preview: { mapClicks: false, draw: false, lookAt: false, preview: false },
}

export const allows = (mode: Mode): Allowed => ALLOWED[mode]

/** The name the mode bar shows */
export const MODE_NAMES: Record<Mode, string> = { navigation: 'Navigation', edit: 'Edit', preview: 'Preview' }
