import { useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { Logo } from '../lib/Logo'

export function MessageList() {
  const messages = useStore((s) => s.messages)
  const ghostMode = useStore((s) => s.ghostMode)
  const copiedId = useStore((s) => s.copiedId)
  const setCopiedId = useStore((s) => s.setCopiedId)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const copy = (id: number, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  return (
    <div className="messages-area">
      {messages.length === 0 && (
        <div className="empty-state">
          <div style={{ marginBottom: 12 }}>
            <Logo size={52} />
          </div>
          <div className="empty-title">Pronto para ajudar</div>
          <div className="empty-sub">
            Digite, cole um texto, ative o Auto-Ouvir
            <br />
            ou use os atalhos rápidos acima.
          </div>
          {ghostMode && (
            <div className="ghost-indicator">
              <Ico name="shield" size={12} color="#5b8cff" /> Modo Fantasma ativo
            </div>
          )}
        </div>
      )}

      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`message msg-${msg.role} ${msg.error ? 'msg-error' : ''} ${
            msg.isAuto ? 'msg-auto' : ''
          }`}
        >
          <div className="msg-header">
            <span className="msg-label">
              {msg.role === 'user' ? (
                <>
                  <Ico name="eye" size={10} /> Você
                </>
              ) : (
                <>
                  <Ico name="zap" size={10} color="#5b8cff" /> Zyon
                </>
              )}
            </span>
            {msg.role === 'assistant' && !msg.streaming && (msg.content || msg.card) && (
              <button
                className="copy-btn"
                onClick={() => copy(msg.id, msg.card ? msg.card.answer : msg.content)}
              >
                <Ico
                  name={copiedId === msg.id ? 'check' : 'copy'}
                  size={10}
                  color={copiedId === msg.id ? '#10b981' : 'currentColor'}
                />
              </button>
            )}
          </div>
          {msg.card ? (
            <div className="answer-card">
              <div className="ac-section ac-primary">
                <span className="ac-label">Resposta</span>
                <p className="ac-text">{msg.card.answer}</p>
              </div>
              <div className="ac-section">
                <span className="ac-label">Ponto-chave</span>
                <p className="ac-text">{msg.card.keyPoint}</p>
              </div>
              <div className="ac-section">
                <span className="ac-label">Transição</span>
                <p className="ac-text">{msg.card.transition}</p>
              </div>
            </div>
          ) : (
            <div className="msg-content">
              {msg.content}
              {msg.streaming && msg.content && <span className="cursor-blink" />}
              {!msg.content && msg.streaming && (
                <div className="thinking-dots">
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </div>
          )}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}
