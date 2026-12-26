import { sheetLayout, useSheet } from '../shared/useSheet'

/** The results' height (ResultsSheet): on a phone half the screen each time they open; on a wider screen whole at first,
 *  then as it was left, closed and opened again too. `unfold` makes a single result whole again, for words typed. */
export function useResultsSheet(visible: boolean) {
  const phone = sheetLayout()
  const [snap, setSnap, unfold] = useSheet(phone ? visible : 'desktop', phone ? 'half' : 'full')
  return { snap, setSnap, unfold }
}
