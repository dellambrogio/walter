// Which of My Hikes the visitor has a copy of (exported, or from an imported file), or was asked to copy and said no: the list
// asks again only once there are enough others (ui/my-hikes/CopyNudge.tsx). Their ids, kept as the marks are (stageMarks.ts)
import { stageMarks } from './stageMarks'

export const { add: addCopied } = stageMarks('walter.copied')
