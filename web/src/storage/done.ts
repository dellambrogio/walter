// The stages marked as done in their panel (stageMarks.ts); they go with My Hikes' Export and Import (myHikes.ts)
import { stageMarks } from './stageMarks'

export const { load: loadDone, set: setDone, add: addDone, onChange: onDoneChange } = stageMarks('walter.done')
