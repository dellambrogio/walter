// The card open whole on a phone (WayCard.tsx): a tap on the map where there's nothing folds it to its short one, before it closes anything

let fold: (() => void) | null = null

/** Said by the card while it's whole; returns what takes it back */
export function onFoldCard(run: () => void): () => void {
  fold = run
  return () => {
    if (fold === run) fold = null
  }
}

/** Folds it; false: none is whole */
export function foldCard(): boolean {
  if (!fold) return false
  fold()
  return true
}
