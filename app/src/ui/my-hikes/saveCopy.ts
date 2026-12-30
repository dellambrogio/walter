import { addCopied } from '../../storage/copied'
import { exportMyHikes, fetchMyHikes } from '../../storage/myHikes'

/** Whether a file can be saved here: not in the Android app, whose WebView (Capacitor's, with its androidBridge) has no downloads */
export const canSaveFiles = (): boolean => !('androidBridge' in window)

/** Saves My Hikes as a file (Data's Export, and the list's Save a copy) */
export async function saveCopy(): Promise<void> {
  const url = URL.createObjectURL(await exportMyHikes())
  const a = document.createElement('a')
  a.href = url
  a.download = `walter-my-hikes-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  if (canSaveFiles()) addCopied((await fetchMyHikes()).features.map((f) => String(f.properties.id)))
}
