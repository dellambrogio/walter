import { SwapIcon } from '../route/toolbarIcons'

/** Beside a hike's name: the other way round. Not for a round trip */
export function SwapButton({ stage, onSwap }: { stage: { from_name: string; to_name: string; swapped?: boolean }; onSwap: () => void }) {
  if (stage.from_name === stage.to_name) return null
  return <button type="button" className="m-swap" aria-label="Swap start and end" aria-pressed={!!stage.swapped} onClick={onSwap}><SwapIcon /></button>
}
