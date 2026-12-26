// The feedback form, made and kept in Tally (tally.so): its answers go there, never through Walter.

import type { Activity } from '../activities/activities'

const FORM = '8Nelro' // public, as in the form's own link

/** The form's address, with what helps to read an answer: the app's version and the activity. A custom activity is just
 * "custom" (its name is the visitor's own), and never the page's address, which can hold a hike. */
export function feedbackUrl(kind: 'embed' | 'page', version: string, activity: Pick<Activity, 'id' | 'custom'>): string {
  const params = new URLSearchParams({ version, activity: activity.custom ? 'custom' : activity.id })
  if (kind === 'page') return `https://tally.so/r/${FORM}?${params}`
  params.set('hideTitle', '1')
  params.set('alignLeft', '1')
  return `https://tally.so/embed/${FORM}?${params}`
}
