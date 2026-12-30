// The panel Good hikes (ui/suggest) comes by itself once a day: the day it was last closed, or a hike picked from it

const KEY = 'walter.suggested'
/** What a link opens instead */
const OPENS = ['stage', 'route', 'hike', 'trail', 'ride', 'mode']

export function suggestDue(link: URLSearchParams, today: string): boolean {
  if (OPENS.some((k) => link.has(k))) return false
  try {
    return localStorage.getItem(KEY) !== today
  } catch {
    return false // nothing is kept: it would come every time
  }
}

export function markSuggested(today: string): void {
  try {
    localStorage.setItem(KEY, today)
  } catch {
    // storage blocked
  }
}
