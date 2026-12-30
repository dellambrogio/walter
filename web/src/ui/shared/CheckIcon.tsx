/** A tick in a circle: white on green when filled (a stage done), else an outline in the text colour */
export function CheckIcon({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.2" fill={filled ? 'var(--done)' : 'none'} stroke={filled ? 'var(--done)' : 'currentColor'} strokeWidth="1.6" />
      <path d="M7.8 12.4l2.9 2.9 5.6-6" stroke={filled ? '#fff' : 'currentColor'} strokeWidth={filled ? 2.4 : 1.6} />
    </svg>
  )
}
