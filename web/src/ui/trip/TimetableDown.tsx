/** The timetable service (transport.opendata.ch) didn't answer: says so in place of its answer, with another try */
export function TimetableDown({ onRetry, className = '' }: { onRetry: () => void; className?: string }) {
  return <LoadFailed className={className} text="The timetable service can't be reached right now." onRetry={onRetry} />
}

/** What couldn't be loaded, and a button to ask again */
export function LoadFailed({ text, onRetry, className = '' }: { text: string; onRetry: () => void; className?: string }) {
  return (
    <p className={`load-failed ${className}`} role="status">
      <span className="err">{text}</span>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </p>
  )
}
