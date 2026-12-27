// The app's modes (spec R1): one at a time, derived from App's state, and what each one allows.
//
// Navigation is the default: browsing, filtering, opening stages, trails and hikes (an open route's mini dock and a viewpoint's panel open the Panorama).
// Edit is drawing a hike: a new one (Draw) or a saved one (its pencil). Preview is the Flyover along an opened route
// (its name from before: links have mode=preview).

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
  /** The Panorama can be started (from a route's mini dock, a viewpoint's panel) */
  panorama: boolean
  /** A route's panel offers the Flyover */
  preview: boolean
}

const ALLOWED: Record<Mode, Allowed> = {
  navigation: { mapClicks: true, draw: true, panorama: true, preview: true },
  // Draw's tile leaves the drawing, so it stays on; the Panorama and Preview wait until the hike is done (R7)
  edit: { mapClicks: true, draw: true, panorama: false, preview: false },
  // The Flyover covers the app: nothing opens from the map, nothing else starts (R18)
  preview: { mapClicks: false, draw: false, panorama: false, preview: false },
}

export const allows = (mode: Mode): Allowed => ALLOWED[mode]

/** Their names, for screen readers */
export const MODE_NAMES: Record<Mode, string> = { navigation: 'Navigation', edit: 'Edit', preview: 'Flyover' }
