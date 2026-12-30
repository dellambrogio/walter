// The Welcome panel, shown once to a new visitor to set the settings: due from the first visit (no version kept
// yet, see version.ts) until it's closed, so a first visit that opened a shared link shows it on the next one.

const KEY = 'walter.onboarding'

/** A first visit (upgradeStore's `previous` is null): the Welcome panel is due */
export function markOnboarding(previous: string | null): void {
  if (previous !== null) return
  try {
    localStorage.setItem(KEY, 'due')
  } catch {
    // storage blocked: nothing is kept anyway, no point in setting it up
  }
}

/** Whether to show the Welcome panel now: due, and the page wasn't opened on something (a stage, route, hike or cycling route) */
export function onboardingDue(link: URLSearchParams): boolean {
  try {
    return localStorage.getItem(KEY) === 'due' && !['stage', 'route', 'hike', 'ride'].some((k) => link.has(k))
  } catch {
    return false
  }
}

/** Closed (done or skipped): never again */
export function finishOnboarding(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // storage blocked
  }
}
