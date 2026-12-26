import { useState } from 'react'

const isPhone = () => matchMedia('(max-width: 720px), (max-height: 500px)').matches // either way up

/** Whether the results show. On a phone (either way up) a hike or place picked leaves little map: the list closes, and
 *  the keyboard; a hike's comes back when its panel closes (`panelOpen`), as on a desktop, where it never left. */
export function useResultsOpen(panelOpen: boolean) {
  const [visible, show] = useState(false)
  const [backAfter, setBackAfter] = useState(false) // the list was closed for the hike picked from it
  const [wasOpen, setWasOpen] = useState(panelOpen)
  if (panelOpen !== wasOpen) {
    setWasOpen(panelOpen)
    if (!panelOpen && backAfter) {
      setBackAfter(false)
      show(true)
    }
  }
  const setVisible = (on: boolean) => {
    setBackAfter(false)
    show(on)
  }
  const closeOnPhone = (picked: 'hike' | 'place') => {
    if (!isPhone()) return
    show(false)
    setBackAfter(picked === 'hike')
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  return { visible, setVisible, closeOnPhone }
}
