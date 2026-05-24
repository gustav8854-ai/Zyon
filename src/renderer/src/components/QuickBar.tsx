import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { QUICK_PROMPTS } from '../lib/prompts'

export function QuickBar({ onPick }: { onPick: (prompt: string) => void }) {
  const isLoading = useStore((s) => s.isLoading)
  return (
    <div className="quick-bar">
      {QUICK_PROMPTS.map((qp) => (
        <button
          key={qp.label}
          className="quick-btn"
          disabled={isLoading}
          onClick={() => onPick(qp.prompt)}
        >
          <Ico name={qp.icon} size={11} />
          {qp.label}
        </button>
      ))}
    </div>
  )
}
