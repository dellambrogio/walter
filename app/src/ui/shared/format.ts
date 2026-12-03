/** 4.5 → "4 h 30" */
export function formatHours(h: number): string {
  const total = Math.round(h * 60)
  const minutes = total % 60
  return `${Math.floor(total / 60)} h${minutes ? ` ${String(minutes).padStart(2, '0')}` : ''}`
}
