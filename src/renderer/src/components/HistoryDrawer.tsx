import { useEffect, useState, type MouseEvent } from 'react'
import { useStore, type Message } from '../store/useStore'
import { Ico } from '../lib/icons'
import { CONTEXT_LABEL } from '../lib/prompts'
import type { ConversationSummary } from '../../../shared/ipc'

function ago(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const s = Math.floor((Date.now() - t) / 1000)
  if (s < 60) return 'agora'
  if (s < 3600) return `${Math.floor(s / 60)} min`
  if (s < 86400) return `${Math.floor(s / 3600)} h`
  return `${Math.floor(s / 86400)} d`
}

export function HistoryDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const conversations = useStore((s) => s.conversations)
  const setConversations = useStore((s) => s.setConversations)
  const setMessages = useStore((s) => s.setMessages)
  const setContextMode = useStore((s) => s.setContextMode)
  const setActiveId = useStore((s) => s.setActiveConversationId)
  const activeId = useStore((s) => s.activeConversationId)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    void (async () => {
      const list = await window.electron.listConversations()
      setConversations(list)
    })()
  }, [open, setConversations])

  const load = async (id: string) => {
    setBusy(true)
    const conv = await window.electron.loadConversation(id)
    if (conv) {
      setMessages(conv.messages as Message[])
      setContextMode(conv.contextMode)
      setActiveId(conv.id)
    }
    setBusy(false)
    onClose()
  }

  const remove = async (e: MouseEvent, id: string) => {
    e.stopPropagation()
    await window.electron.deleteConversation(id)
    const list = await window.electron.listConversations()
    setConversations(list)
    if (id === activeId) {
      setMessages([])
      setActiveId(null)
    }
  }

  const create = () => {
    setMessages([])
    setActiveId(null)
    onClose()
  }

  if (!open) return null
  return (
    <div className="history-overlay" onClick={onClose}>
      <div className="history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="history-head">
          <span className="bar-title">Conversas</span>
          <button className="ghost-btn" onClick={onClose} title="Fechar">
            <Ico name="close" size={13} />
          </button>
        </div>
        <button className="history-new" onClick={create} disabled={busy}>
          <Ico name="plus" size={12} /> Nova conversa
        </button>
        <div className="history-list">
          {conversations.length === 0 && (
            <div className="history-empty">Nenhuma conversa salva ainda.</div>
          )}
          {conversations.map((c: ConversationSummary) => (
            <button
              key={c.id}
              className={`history-item ${c.id === activeId ? 'active' : ''}`}
              onClick={() => load(c.id)}
              disabled={busy}
            >
              <div className="history-item-main">
                <span className="history-item-title">{c.title}</span>
                <span className="history-item-sub">
                  {CONTEXT_LABEL[c.contextMode]} · {ago(c.updatedAt)}
                </span>
              </div>
              <span
                className="history-item-del"
                role="button"
                tabIndex={0}
                onClick={(e) => remove(e, c.id)}
                title="Excluir"
              >
                <Ico name="trash" size={11} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
