// A detail panel's drawer on a phone (ui/shared/Drawer.tsx): open or closed

import { useState } from 'react'

/** The drawer's state: closed again whenever `key` changes (another stage, a hike starting to be drawn…) */
export function useDrawer(key: unknown): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false)
  const [openFor, setOpenFor] = useState(key)
  if (key !== openFor) {
    setOpenFor(key)
    setOpen(false)
  }
  return [open, setOpen]
}
