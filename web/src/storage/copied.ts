// Which of My Hikes the visitor has a copy of (exported, or from an imported file), or was asked to copy and said no: the list
// asks again only once there are enough others (ui/my-hikes/CopyNudge.tsx). Their ids, kept as the marks are (stageMarks.ts)
import { stageMarks } from './stageMarks'

export const { load: loadCopied, add: addCopied, onChange: onCopiedChange } = stageMarks('walter.copied')

/** This many hikes without a copy are worth asking for, the first time and after it */
const FIRST = 3
const AGAIN = 5

/** How many hikes to ask a copy for; 0: none yet */
export function copyDue(ids: readonly number[], copied: readonly string[]): number {
  const fresh = ids.filter((id) => !copied.includes(String(id))).length
  return fresh >= (copied.length ? AGAIN : FIRST) ? fresh : 0
}
