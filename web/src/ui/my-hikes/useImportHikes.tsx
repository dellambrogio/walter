// Import, of a file exported before: in the Data dialog and in the list of My Hikes

import { useRef } from 'react'
import { addCopied } from '../../storage/copied'
import { importMyHikes } from '../../storage/myHikes'
import { notify } from '../notification/notifications'

/** `field` goes anywhere in the page (it doesn't show); `pick` asks for the file */
export function useImportHikes(onImported: () => void) {
  const file = useRef<HTMLInputElement>(null)
  const upload = async (f: File | undefined) => {
    if (!f) return
    try {
      const { hikes, done, ids } = await importMyHikes(f)
      addCopied(ids.map(String)) // the file is their copy
      notify(`Imported ${hikes} hike${hikes === 1 ? '' : 's'} into My Hikes${done ? `, and ${done} hiked mark${done === 1 ? '' : 's'}` : ''}.`)
      onImported()
    } catch (e) {
      notify((e as Error).message)
    }
  }
  return {
    pick: () => file.current?.click(),
    field: <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => {
      void upload(e.target.files?.[0])
      e.target.value = '' // the same file can be picked again
    }} />,
  }
}
