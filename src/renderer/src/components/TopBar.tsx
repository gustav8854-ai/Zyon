import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { Logo } from '../lib/Logo'
import { CONTEXT_LABEL } from '../lib/prompts'
import { toggleGhost } from '../lib/actions'

export function TopBar({
  onOpenSettings,
  onOpenHistory
}: {
  onOpenSettings: () => void
  onOpenHistory: () => void
}) {
  const contextMode = useStore((s) => s.contextMode)
  const status = useStore((s) => s.status)
  const ghostMode = useStore((s) => s.ghostMode)
  const clearMessages = useStore((s) => s.clearMessages)
  const setActiveId = useStore((s) => s.setActiveConversationId)
  const newChat = () => {
    clearMessages()
    setActiveId(null)
  }

  const statusLabel = status === 'ready' ? 'Pronto' : status === 'processing' ? 'Pensando' : 'Erro'

  return (
    <div className="top-bar drag">
      <div className="brand-row">
        <Logo size={24} />
        <div className="brand-info">
          <span className="brand-name-sm">Zyon Copilot</span>
          <span className="ctx-badge">{CONTEXT_LABEL[contextMode]}</span>
        </div>
      </div>
      <div className="bar-center">
        <div className={`status-pill pill-${status}`}>
          <div className="status-dot" />
          {statusLabel}
        </div>
      </div>
      <div className="bar-actions nodrag">
        <button
          className={`cap-toggle ${ghostMode ? 'active-ghost' : ''}`}
          onClick={toggleGhost}
          title="Modo Fantasma"
        >
          <Ico name="ghost" size={13} color={ghostMode ? '#5b8cff' : 'currentColor'} />
        </button>
        <button className="ghost-btn" onClick={onOpenHistory} title="Conversas">
          <Ico name="list" size={13} />
        </button>
        <button className="ghost-btn" onClick={onOpenSettings} title="Configurações">
          <Ico name="settings" size={13} />
        </button>
        <button className="ghost-btn" onClick={newChat} title="Nova conversa">
          <Ico name="plus" size={13} />
        </button>
        <button
          className="ghost-btn"
          onClick={() => window.electron.minimizeWindow()}
          title="Minimizar"
        >
          <Ico name="minimize" size={13} />
        </button>
        <button
          className="ghost-btn danger"
          onClick={() => window.electron.hideWindow()}
          title="Fechar"
        >
          <Ico name="close" size={13} />
        </button>
      </div>
    </div>
  )
}
