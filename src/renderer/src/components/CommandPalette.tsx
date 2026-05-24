import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { CONTEXT_LABEL } from '../lib/prompts'
import { toggleGhost, toggleClickThrough, changeOpacity, changeContext } from '../lib/actions'
import type { ContextMode } from '../../../shared/ipc'

interface Cmd {
  id: string
  label: string
  hint?: string
  run: () => void
}

// Casca: monta o corpo APENAS quando aberto, garantindo estado fresco
// a cada abertura — sem precisar de setState dentro de useEffect.
export function CommandPalette() {
  const open = useStore((s) => s.paletteOpen)
  const setOpen = useStore((s) => s.setPaletteOpen)
  if (!open) return null
  return <PaletteBody onClose={() => setOpen(false)} />
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const setHistoryOpen = useStore((s) => s.setHistoryOpen)
  const setView = useStore((s) => s.setView)
  const clearMessages = useStore((s) => s.clearMessages)
  const setActiveId = useStore((s) => s.setActiveConversationId)
  const [query, setQuery] = useState('')
  const [idx, setIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Foco imperativo no input (não é state — não viola a regra do react-hooks).
    inputRef.current?.focus()
  }, [])

  const commands: Cmd[] = useMemo(
    () => [
      {
        id: 'new',
        label: 'Nova conversa',
        hint: 'limpa o chat e começa uma nova',
        run: () => {
          clearMessages()
          setActiveId(null)
        }
      },
      { id: 'history', label: 'Abrir conversas (histórico)', run: () => setHistoryOpen(true) },
      { id: 'settings', label: 'Abrir configurações', run: () => setView('settings') },
      { id: 'chat', label: 'Voltar para o chat', run: () => setView('chat') },
      { id: 'ghost', label: 'Modo Fantasma: alternar', run: toggleGhost },
      {
        id: 'ct',
        label: 'Click-through: alternar',
        hint: 'cliques atravessam o painel',
        run: toggleClickThrough
      },
      {
        id: 'hide',
        label: 'Esconder agora (pânico)',
        hint: 'Ctrl+Shift+H',
        run: () => window.electron.hideWindow()
      },
      ...(Object.keys(CONTEXT_LABEL) as ContextMode[]).map((m) => ({
        id: `ctx-${m}`,
        label: `Contexto: ${CONTEXT_LABEL[m]}`,
        run: () => changeContext(m)
      })),
      {
        id: 'op-down',
        label: 'Diminuir opacidade',
        run: () => changeOpacity(useStore.getState().opacity - 0.1)
      },
      {
        id: 'op-up',
        label: 'Aumentar opacidade',
        run: () => changeOpacity(useStore.getState().opacity + 0.1)
      }
    ],
    [clearMessages, setActiveId, setHistoryOpen, setView]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((c) => c.label.toLowerCase().includes(q))
  }, [query, commands])

  // Derivado: índice seguro sem precisar de useEffect/setState.
  const safeIdx = filtered.length === 0 ? 0 : Math.min(idx, filtered.length - 1)

  const run = (c: Cmd) => {
    onClose()
    c.run()
  }

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIdx((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const c = filtered[safeIdx]
      if (c) run(c)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  return (
    <div className="palette-overlay" onClick={onClose}>
      <div className="palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Ico name="search" size={13} />
          <input
            ref={inputRef}
            className="palette-input"
            placeholder="Procurar comandos…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIdx(0)
            }}
            onKeyDown={handleKey}
          />
          <kbd className="palette-esc">Esc</kbd>
        </div>
        <div className="palette-list">
          {filtered.length === 0 && <div className="palette-empty">Nenhum comando.</div>}
          {filtered.map((c, i) => (
            <button
              key={c.id}
              className={`palette-item ${i === safeIdx ? 'active' : ''}`}
              onMouseEnter={() => setIdx(i)}
              onClick={() => run(c)}
            >
              <span className="palette-label">{c.label}</span>
              {c.hint && <span className="palette-hint">{c.hint}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
