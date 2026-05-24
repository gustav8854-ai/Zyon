import { app } from 'electron'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  ConversationSchema,
  type Conversation,
  type ConversationSummary
} from '../shared/ipc'
import { logError } from './logger'

// Conversas como JSON único em userData. Volume típico (centenas de conversas
// curtas) é confortável; quando virar problema, fragmentar por id.
function filePath(): string {
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  return join(dir, 'conversations.json')
}

interface Store {
  conversations: Conversation[]
}

function readAll(): Store {
  const fp = filePath()
  if (!existsSync(fp)) return { conversations: [] }
  try {
    const raw = JSON.parse(readFileSync(fp, 'utf8')) as Store
    // Não falha tudo se um item estiver corrompido — filtra os válidos.
    const valid: Conversation[] = []
    for (const c of raw.conversations ?? []) {
      const parsed = ConversationSchema.safeParse(c)
      if (parsed.success) valid.push(parsed.data)
    }
    return { conversations: valid }
  } catch (err) {
    logError('conversations.read', err)
    return { conversations: [] }
  }
}

function writeAll(store: Store): void {
  try {
    writeFileSync(filePath(), JSON.stringify(store, null, 2), 'utf8')
  } catch (err) {
    logError('conversations.write', err)
  }
}

export function listConversations(): ConversationSummary[] {
  const { conversations } = readAll()
  return conversations
    .map(({ messages: _m, ...rest }) => rest)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
}

export function loadConversation(id: string): Conversation | null {
  const { conversations } = readAll()
  return conversations.find((c) => c.id === id) ?? null
}

export function saveConversation(conv: Conversation): boolean {
  const parsed = ConversationSchema.safeParse(conv)
  if (!parsed.success) return false
  const store = readAll()
  const idx = store.conversations.findIndex((c) => c.id === parsed.data.id)
  if (idx >= 0) {
    // Preserva o createdAt original (renderer só dita updatedAt/conteúdo).
    const existing = store.conversations[idx]!
    store.conversations[idx] = { ...parsed.data, createdAt: existing.createdAt }
  } else {
    store.conversations.push(parsed.data)
  }
  writeAll(store)
  return true
}

export function deleteConversation(id: string): boolean {
  const store = readAll()
  const before = store.conversations.length
  store.conversations = store.conversations.filter((c) => c.id !== id)
  if (store.conversations.length === before) return false
  writeAll(store)
  return true
}
