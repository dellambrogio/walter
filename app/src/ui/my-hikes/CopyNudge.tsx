import { useSyncExternalStore } from 'react'
import { addCopied, copyDue, loadCopied, onCopiedChange } from '../../storage/copied'
import { CloseIcon } from '../shared/CloseIcon'
import { isPhone } from '../shared/platform'
import { canSaveFiles, saveCopy } from './saveCopy'

/** Over the list of My Hikes, once some have no copy: they're lost with the browser's data or the phone. A copy or the × puts it
 *  away until there are more (storage/copied.ts) */
export function CopyNudge({ ids }: { ids: number[] }) {
  const copied = useSyncExternalStore(onCopiedChange, loadCopied)
  const due = copyDue(ids, copied)
  if (!due || !canSaveFiles()) return null
  return (
    <div className="copy-nudge" role="note">
      <p>
        {due === ids.length ? `Your ${due} hikes` : `${due} of your hikes`} are only {isPhone() ? 'on this phone' : 'in this browser'}.{' '}
        <button type="button" className="link" onClick={() => void saveCopy()}>
          Save a copy
        </button>
      </p>
      <button type="button" className="close pill" aria-label="Not now" title="Not now" onClick={() => addCopied(ids.map(String))}>
        <CloseIcon />
      </button>
    </div>
  )
}
