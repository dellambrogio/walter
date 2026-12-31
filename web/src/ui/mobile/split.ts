// A wide window's column in two: the list over what's opened from it. How much of it the list has, 0 to 1, kept in this browser

const KEY = 'walter.split'
export const USUAL = 0.42
const LEAST_LIST = 150 // px: a row under the tabs is still seen
const LEAST_DETAILS = 190 // its name, its figures and the main button

/** The list's share kept within what leaves room for both, in a column this high (px) */
export function fitShare(share: number, height: number): number {
  const most = 1 - LEAST_DETAILS / height
  const least = LEAST_LIST / height
  return least >= most ? USUAL : Math.min(most, Math.max(least, share)) // too low a window for both: as usual
}

export function readShare(raw: string | null): number {
  const share = raw === null ? NaN : Number(raw)
  return share > 0 && share < 1 ? share : USUAL
}

export function loadShare(): number {
  try { return readShare(localStorage.getItem(KEY)) } catch { return USUAL }
}

export function saveShare(share: number): void {
  try { localStorage.setItem(KEY, share.toFixed(3)) } catch { /* not kept */ }
}
