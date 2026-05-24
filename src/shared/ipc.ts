import { z } from 'zod'

// ── Domínio ──
export const ContextModeSchema = z.enum(['general', 'interview', 'ead', 'meeting'])
export type ContextMode = z.infer<typeof ContextModeSchema>

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string()
})
export type ChatMessage = z.infer<typeof ChatMessageSchema>

// ── Payloads validados na fronteira do main ──
export const ChatSendSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1),
  contextMode: ContextModeSchema
})
export type ChatSendPayload = z.infer<typeof ChatSendSchema>

export const VisionSchema = z.object({
  imageBase64: z.string().min(1),
  contextMode: ContextModeSchema
})
export type VisionPayload = z.infer<typeof VisionSchema>

export const RelevanceSchema = z.object({
  transcript: z.string().min(1)
})
export type RelevancePayload = z.infer<typeof RelevanceSchema>

// Resposta estruturada do modo Entrevista (renderizada como card).
export const InterviewCardSchema = z.object({
  answer: z.string(),
  keyPoint: z.string(),
  transition: z.string()
})
export type InterviewCard = z.infer<typeof InterviewCardSchema>

// Conversa persistida em disco (JSON em userData).
export const PersistedMessageSchema = z.object({
  id: z.number(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  error: z.boolean().optional(),
  isAuto: z.boolean().optional(),
  card: InterviewCardSchema.optional()
})
export type PersistedMessage = z.infer<typeof PersistedMessageSchema>

export const ConversationSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  contextMode: ContextModeSchema,
  messages: z.array(PersistedMessageSchema),
  createdAt: z.string(),
  updatedAt: z.string()
})
export type Conversation = z.infer<typeof ConversationSchema>
export type ConversationSummary = Omit<Conversation, 'messages'>

// ── Settings expostos ao renderer (NUNCA segredos crus) ──
export const AllSettingsSchema = z.object({
  hasClaudeKey: z.boolean(),
  hasDeepgramKey: z.boolean(),
  hasElevenLabsKey: z.boolean(),
  hasResume: z.boolean(),
  hasJobDescription: z.boolean(),
  ghostMode: z.boolean(),
  windowOpacity: z.number(),
  alwaysOnTop: z.boolean(),
  edgeHover: z.boolean(),
  clickThrough: z.boolean(),
  autoListen: z.boolean(),
  autoScreen: z.boolean(),
  ttsEnabled: z.boolean(),
  contextMode: ContextModeSchema
})
export type AllSettings = z.infer<typeof AllSettingsSchema>

// ── Nomes de canais (fonte única, sem strings soltas) ──
export const CH = {
  getApiKey: 'get-api-key',
  setApiKey: 'set-api-key',
  getDeepgramKey: 'get-deepgram-key',
  setDeepgramKey: 'set-deepgram-key',
  getElevenLabsKey: 'get-elevenlabs-key',
  setElevenLabsKey: 'set-elevenlabs-key',
  getResume: 'get-resume',
  setResume: 'set-resume',
  getJobDescription: 'get-job-description',
  setJobDescription: 'set-job-description',
  getSetting: 'get-setting',
  setSetting: 'set-setting',
  getAllSettings: 'get-all-settings',
  hideWindow: 'hide-window',
  minimizeWindow: 'minimize-window',
  showWindow: 'show-window',
  setOpacity: 'set-opacity',
  setGhostMode: 'set-ghost-mode',
  setClickThrough: 'set-click-through',
  setAlwaysOnTop: 'set-always-on-top',
  chatSend: 'chat:send',
  chatVision: 'chat:vision',
  chatRelevance: 'chat:relevance',
  conversationsList: 'conv:list',
  conversationsLoad: 'conv:load',
  conversationsSave: 'conv:save',
  conversationsDelete: 'conv:delete',
  chatToken: 'chat:token',
  chatCard: 'chat:card',
  chatDone: 'chat:done',
  chatError: 'chat:error',
  ghostModeChanged: 'ghost-mode-changed',
  opacityChanged: 'opacity-changed',
  clickThroughChanged: 'click-through-changed'
} as const

export type EventChannel =
  | typeof CH.chatToken
  | typeof CH.chatCard
  | typeof CH.chatDone
  | typeof CH.chatError
  | typeof CH.ghostModeChanged
  | typeof CH.opacityChanged
  | typeof CH.clickThroughChanged

// Usage da Anthropic é repassado opaco ao renderer.
export type ChatUsage = unknown

// ── Superfície tipada do window.electron (preload expõe exatamente isto) ──
export interface ZyonBridge {
  getApiKey(): Promise<string>
  setApiKey(key: string): Promise<boolean>
  getDeepgramKey(): Promise<string>
  setDeepgramKey(key: string): Promise<boolean>
  getElevenLabsKey(): Promise<string>
  setElevenLabsKey(key: string): Promise<boolean>
  getResume(): Promise<string>
  setResume(text: string): Promise<boolean>
  getJobDescription(): Promise<string>
  setJobDescription(text: string): Promise<boolean>

  getSetting(key: string): Promise<unknown>
  setSetting(key: string, value: unknown): Promise<boolean>
  getAllSettings(): Promise<AllSettings>

  hideWindow(): Promise<void>
  minimizeWindow(): Promise<void>
  showWindow(): Promise<void>
  setOpacity(value: number): Promise<void>
  setGhostMode(enabled: boolean): Promise<void>
  setClickThrough(enabled: boolean): Promise<void>
  setAlwaysOnTop(value: boolean): Promise<void>

  onGhostModeChanged(cb: (v: boolean) => void): void
  onOpacityChanged(cb: (v: number) => void): void
  onClickThroughChanged(cb: (v: boolean) => void): void
  removeAllListeners(channel: EventChannel): void

  relevanceGate(transcript: string): Promise<boolean>

  listConversations(): Promise<ConversationSummary[]>
  loadConversation(id: string): Promise<Conversation | null>
  saveConversation(conv: Conversation): Promise<boolean>
  deleteConversation(id: string): Promise<boolean>

  sendChat(payload: ChatSendPayload): void
  sendVision(payload: VisionPayload): void
  onChatToken(cb: (delta: string) => void): () => void
  onChatCard(cb: (card: InterviewCard) => void): () => void
  onChatDone(cb: (usage: ChatUsage) => void): () => void
  onChatError(cb: (message: string) => void): () => void
}
