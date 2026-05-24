import { useRef } from 'react'
import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { CONTEXT_LABEL } from '../lib/prompts'
import { changeContext } from '../lib/actions'
import { useAutosizeTextarea } from '../hooks/useAutosizeTextarea'
import type { ContextMode } from '../../../shared/ipc'

export function InputArea({
  textareaRef,
  onSend
}: {
  textareaRef: React.RefObject<HTMLTextAreaElement>
  onSend: () => void
}) {
  const input = useStore((s) => s.input)
  const setInput = useStore((s) => s.setInput)
  const isLoading = useStore((s) => s.isLoading)
  const contextMode = useStore((s) => s.contextMode)
  const localRef = useRef<HTMLTextAreaElement>(null)
  const ref = textareaRef ?? localRef

  useAutosizeTextarea(ref, input)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }

  return (
    <div className="input-area">
      <div className="context-selector">
        {(Object.entries(CONTEXT_LABEL) as [ContextMode, string][]).map(([k, v]) => (
          <button
            key={k}
            className={`ctx-mini ${contextMode === k ? 'active' : ''}`}
            onClick={() => changeContext(k)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="input-row">
        <textarea
          ref={ref}
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Digite, cole texto ou use Auto-Ouvir... (Enter envia)"
          rows={1}
          disabled={isLoading}
        />
        <button
          className={`send-btn ${isLoading ? 'loading' : ''}`}
          onClick={onSend}
          disabled={isLoading || !input.trim()}
        >
          {isLoading ? <div className="spinner" /> : <Ico name="send" size={14} color="white" />}
        </button>
      </div>
    </div>
  )
}
