import { create } from 'zustand'
import type { ContextMode, InterviewCard, ConversationSummary } from '../../../shared/ipc'

export type View = 'loading' | 'setup' | 'chat' | 'settings'
export type Status = 'ready' | 'processing' | 'error'
export type Role = 'user' | 'assistant'

export interface Message {
  id: number
  role: Role
  content: string
  streaming?: boolean
  error?: boolean
  isAuto?: boolean
  card?: InterviewCard
}

export interface KeyFlags {
  hasClaudeKey: boolean
  hasDeepgramKey: boolean
  hasElevenLabsKey: boolean
  hasResume: boolean
  hasJobDescription: boolean
}

interface ZyonState {
  // UI
  view: View
  setView: (v: View) => void

  input: string
  setInput: (v: string) => void

  // Conversa
  messages: Message[]
  addMessages: (msgs: Message[]) => void
  appendToMessage: (id: number, chunk: string) => void
  patchMessage: (id: number, patch: Partial<Message>) => void
  clearMessages: () => void
  setMessages: (msgs: Message[]) => void

  // Persistência de conversas
  activeConversationId: string | null
  setActiveConversationId: (id: string | null) => void
  conversations: ConversationSummary[]
  setConversations: (list: ConversationSummary[]) => void

  // Overlays globais (command palette, drawer de conversas)
  paletteOpen: boolean
  setPaletteOpen: (v: boolean) => void
  historyOpen: boolean
  setHistoryOpen: (v: boolean) => void

  // Streaming
  isLoading: boolean
  setLoading: (v: boolean) => void
  status: Status
  setStatus: (s: Status) => void

  // Chaves (presença) e prefs
  flags: KeyFlags
  setFlags: (f: KeyFlags) => void
  ghostMode: boolean
  setGhostMode: (v: boolean) => void
  clickThrough: boolean
  setClickThrough: (v: boolean) => void
  opacity: number
  setOpacity: (v: number) => void
  autoListen: boolean
  setAutoListen: (v: boolean) => void
  autoScreen: boolean
  setAutoScreen: (v: boolean) => void
  ttsEnabled: boolean
  setTtsEnabled: (v: boolean) => void
  contextMode: ContextMode
  setContextMode: (m: ContextMode) => void

  // Transcrição / UI auxiliar
  isTranscribing: boolean
  transcriptBuffer: string
  setTranscript: (isTranscribing: boolean, buffer: string) => void
  copiedId: number | null
  setCopiedId: (id: number | null) => void
}

export const useStore = create<ZyonState>((set) => ({
  view: 'loading',
  setView: (v) => set({ view: v }),

  input: '',
  setInput: (v) => set({ input: v }),

  messages: [],
  addMessages: (msgs) => set((s) => ({ messages: [...s.messages, ...msgs] })),
  appendToMessage: (id, chunk) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + chunk } : m))
    })),
  patchMessage: (id, patch) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m))
    })),
  clearMessages: () => set({ messages: [] }),
  setMessages: (msgs) => set({ messages: msgs }),

  activeConversationId: null,
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  conversations: [],
  setConversations: (list) => set({ conversations: list }),

  paletteOpen: false,
  setPaletteOpen: (v) => set({ paletteOpen: v }),
  historyOpen: false,
  setHistoryOpen: (v) => set({ historyOpen: v }),

  isLoading: false,
  setLoading: (v) => set({ isLoading: v }),
  status: 'ready',
  setStatus: (s) => set({ status: s }),

  flags: {
    hasClaudeKey: false,
    hasDeepgramKey: false,
    hasElevenLabsKey: false,
    hasResume: false,
    hasJobDescription: false
  },
  setFlags: (f) => set({ flags: f }),
  ghostMode: false,
  setGhostMode: (v) => set({ ghostMode: v }),
  clickThrough: false,
  setClickThrough: (v) => set({ clickThrough: v }),
  opacity: 1,
  setOpacity: (v) => set({ opacity: v }),
  autoListen: false,
  setAutoListen: (v) => set({ autoListen: v }),
  autoScreen: false,
  setAutoScreen: (v) => set({ autoScreen: v }),
  ttsEnabled: false,
  setTtsEnabled: (v) => set({ ttsEnabled: v }),
  contextMode: 'general',
  setContextMode: (m) => set({ contextMode: m }),

  isTranscribing: false,
  transcriptBuffer: '',
  setTranscript: (isTranscribing, buffer) => set({ isTranscribing, transcriptBuffer: buffer }),
  copiedId: null,
  setCopiedId: (id) => set({ copiedId: id })
}))
