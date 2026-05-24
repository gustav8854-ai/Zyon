import { contextBridge, ipcRenderer } from 'electron'
import {
  CH,
  type ZyonBridge,
  type AllSettings,
  type ChatSendPayload,
  type VisionPayload,
  type ChatUsage,
  type EventChannel,
  type InterviewCard,
  type Conversation,
  type ConversationSummary
} from '../shared/ipc'

const api: ZyonBridge = {
  getApiKey: () => ipcRenderer.invoke(CH.getApiKey) as Promise<string>,
  setApiKey: (k) => ipcRenderer.invoke(CH.setApiKey, k) as Promise<boolean>,
  getDeepgramKey: () => ipcRenderer.invoke(CH.getDeepgramKey) as Promise<string>,
  setDeepgramKey: (k) => ipcRenderer.invoke(CH.setDeepgramKey, k) as Promise<boolean>,
  getElevenLabsKey: () => ipcRenderer.invoke(CH.getElevenLabsKey) as Promise<string>,
  setElevenLabsKey: (k) => ipcRenderer.invoke(CH.setElevenLabsKey, k) as Promise<boolean>,
  getResume: () => ipcRenderer.invoke(CH.getResume) as Promise<string>,
  setResume: (t) => ipcRenderer.invoke(CH.setResume, t) as Promise<boolean>,
  getJobDescription: () => ipcRenderer.invoke(CH.getJobDescription) as Promise<string>,
  setJobDescription: (t) => ipcRenderer.invoke(CH.setJobDescription, t) as Promise<boolean>,

  getSetting: (k) => ipcRenderer.invoke(CH.getSetting, k),
  setSetting: (k, v) => ipcRenderer.invoke(CH.setSetting, k, v) as Promise<boolean>,
  getAllSettings: () => ipcRenderer.invoke(CH.getAllSettings) as Promise<AllSettings>,

  hideWindow: () => ipcRenderer.invoke(CH.hideWindow) as Promise<void>,
  minimizeWindow: () => ipcRenderer.invoke(CH.minimizeWindow) as Promise<void>,
  showWindow: () => ipcRenderer.invoke(CH.showWindow) as Promise<void>,
  setOpacity: (v) => ipcRenderer.invoke(CH.setOpacity, v) as Promise<void>,
  setGhostMode: (v) => ipcRenderer.invoke(CH.setGhostMode, v) as Promise<void>,
  setClickThrough: (v) => ipcRenderer.invoke(CH.setClickThrough, v) as Promise<void>,
  setAlwaysOnTop: (v) => ipcRenderer.invoke(CH.setAlwaysOnTop, v) as Promise<void>,

  onGhostModeChanged: (cb) => {
    ipcRenderer.on(CH.ghostModeChanged, (_e, v: boolean) => cb(v))
  },
  onOpacityChanged: (cb) => {
    ipcRenderer.on(CH.opacityChanged, (_e, v: number) => cb(v))
  },
  onClickThroughChanged: (cb) => {
    ipcRenderer.on(CH.clickThroughChanged, (_e, v: boolean) => cb(v))
  },
  removeAllListeners: (channel: EventChannel) => {
    ipcRenderer.removeAllListeners(channel)
  },

  relevanceGate: (transcript: string) =>
    ipcRenderer.invoke(CH.chatRelevance, { transcript }) as Promise<boolean>,

  listConversations: () =>
    ipcRenderer.invoke(CH.conversationsList) as Promise<ConversationSummary[]>,
  loadConversation: (id: string) =>
    ipcRenderer.invoke(CH.conversationsLoad, id) as Promise<Conversation | null>,
  saveConversation: (conv: Conversation) =>
    ipcRenderer.invoke(CH.conversationsSave, conv) as Promise<boolean>,
  deleteConversation: (id: string) =>
    ipcRenderer.invoke(CH.conversationsDelete, id) as Promise<boolean>,

  sendChat: (payload: ChatSendPayload) => ipcRenderer.send(CH.chatSend, payload),
  sendVision: (payload: VisionPayload) => ipcRenderer.send(CH.chatVision, payload),

  onChatToken: (cb) => {
    const h = (_e: unknown, delta: string) => cb(delta)
    ipcRenderer.on(CH.chatToken, h)
    return () => ipcRenderer.removeListener(CH.chatToken, h)
  },
  onChatCard: (cb) => {
    const h = (_e: unknown, card: InterviewCard) => cb(card)
    ipcRenderer.on(CH.chatCard, h)
    return () => ipcRenderer.removeListener(CH.chatCard, h)
  },
  onChatDone: (cb) => {
    const h = (_e: unknown, usage: ChatUsage) => cb(usage)
    ipcRenderer.on(CH.chatDone, h)
    return () => ipcRenderer.removeListener(CH.chatDone, h)
  },
  onChatError: (cb) => {
    const h = (_e: unknown, message: string) => cb(message)
    ipcRenderer.on(CH.chatError, h)
    return () => ipcRenderer.removeListener(CH.chatError, h)
  }
}

contextBridge.exposeInMainWorld('electron', api)
