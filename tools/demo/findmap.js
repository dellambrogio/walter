// Run in the page: puts the app's MapLibre map on window.__map, for the recording to project and move it
(() => {
  // The MapLibre map behind the canvas, found through React's fiber tree (a ref holding it)
  if (window.__map) return true
  const el = document.querySelector('.maplibregl-map')
  let key = Object.keys(el).find((k) => k.startsWith('__reactFiber'))
  let f = el[key]
  while (f) {
    let h = f.memoizedState
    while (h) {
      const v = h.memoizedState
      if (v && typeof v === 'object' && v.current && typeof v.current.project === 'function') { window.__map = v.current; return true }
      h = h.next
    }
    f = f.return
  }
  return false
})()
