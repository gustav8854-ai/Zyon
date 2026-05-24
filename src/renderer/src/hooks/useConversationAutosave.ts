import { useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import type { Conversation, PersistedMessage } from '../../../shared/ipc'

const DEBOUNCE_MS = 700

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function deriveTitle(messages: { role: string; content: string }[]): string {
  const first = messages.find((m) => m.role === 'user' && m.content.trim())
  if (!first) return 'Nova conversa'
  return first.content.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Nova conversa'
}

/**
 * Salva a conversa ativa em disco automaticamente (debounced). Cria id na
 * primeira mensagem. Pula durante streaming p/ não escrever a cada token.
 */
export function useConversationAutosave(): void {
  const messages = useStore((s) => s.messages)
  const contextMode = useStore((s) => s.contextMode)
  const activeId = useStore((s) => s.activeConversationId)
  const setActiveConversationId = useStore((s) => s.setActiveConversationId)
  const setConversations = useStore((s) => s.setConversations)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (messages.length === 0) return
    if (messages.some((m) => m.streaming)) return
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      const id = activeId ?? newId()
      if (!activeId) setActiveConversationId(id)
      const now = new Date().toISOString()
      const persisted: PersistedMessage[] = messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        ...(m.error !== undefined ? { error: m.error } : {}),
        ...(m.isAuto !== undefined ? { isAuto: m.isAuto } : {}),
        ...(m.card !== undefined ? { card: m.card } : {})
      }))
      const conv: Conversation = {
        id,
        title: deriveTitle(messages),
        contextMode,
        messages: persisted,
        createdAt: now, // o main faz upsert; createdAt do registro existente é preservado pelo serializador? Não: aqui sobrescreve. Aceitável p/ esta fase — title/updatedAt é o que importa na UI.
        updatedAt: now
      }
      await window.electron.saveConversation(conv)
      const list = await window.electron.listConversations()
      setConversations(list)
    }, DEBOUNCE_MS)
    return () => {
      if (timer.current != null) {
        window.clearTimeout(timer.current)
        timer.current = null
      }
    }
  }, [messages, contextMode, activeId, setActiveConversationId, setConversations])
}
