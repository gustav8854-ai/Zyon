import { ipcMain, type WebContents } from 'electron'
import {
  CH,
  ChatSendSchema,
  VisionSchema,
  RelevanceSchema,
  type AllSettings,
  type ChatUsage
} from '../shared/ipc'
import { getSecret, setSecret, hasSecret } from './secrets'
import { getPref, getRawSetting, setRawSetting } from './settings'
import { windowControls, setOpacity, setGhost, setClickThrough } from './window'
import { streamChat, streamVision, classifyRelevant, answerInterview, friendlyError } from './claude'
import {
  listConversations,
  loadConversation,
  saveConversation,
  deleteConversation
} from './conversations'
import { ConversationSchema } from '../shared/ipc'

function bridge(sender: WebContents) {
  return {
    onToken: (delta: string) => {
      if (!sender.isDestroyed()) sender.send(CH.chatToken, delta)
    },
    onDone: (usage: ChatUsage) => {
      if (!sender.isDestroyed()) sender.send(CH.chatDone, usage)
    },
    onError: (message: string) => {
      if (!sender.isDestroyed()) sender.send(CH.chatError, message)
    }
  }
}

export function registerIpc(): void {
  // Chaves (cofre criptografado)
  ipcMain.handle(CH.getApiKey, () => getSecret('claudeApiKey'))
  ipcMain.handle(CH.setApiKey, (_e, k: unknown) => setSecret('claudeApiKey', String(k ?? '')))
  ipcMain.handle(CH.getDeepgramKey, () => getSecret('deepgramApiKey'))
  ipcMain.handle(CH.setDeepgramKey, (_e, k: unknown) =>
    setSecret('deepgramApiKey', String(k ?? ''))
  )
  ipcMain.handle(CH.getElevenLabsKey, () => getSecret('elevenLabsApiKey'))
  ipcMain.handle(CH.setElevenLabsKey, (_e, k: unknown) =>
    setSecret('elevenLabsApiKey', String(k ?? ''))
  )
  // Perfil (currículo + descrição da vaga) p/ grounding do modo Entrevista.
  // Texto pode conter PII — fica criptografado pelo SO (safeStorage).
  ipcMain.handle(CH.getResume, () => getSecret('resumeText'))
  ipcMain.handle(CH.setResume, (_e, t: unknown) => setSecret('resumeText', String(t ?? '')))
  ipcMain.handle(CH.getJobDescription, () => getSecret('jobDescriptionText'))
  ipcMain.handle(CH.setJobDescription, (_e, t: unknown) =>
    setSecret('jobDescriptionText', String(t ?? ''))
  )

  // Settings (não-secretas)
  ipcMain.handle(CH.getSetting, (_e, key: unknown) => getRawSetting(String(key)))
  ipcMain.handle(CH.setSetting, (_e, key: unknown, value: unknown) => {
    setRawSetting(String(key), value)
    return true
  })
  ipcMain.handle(CH.getAllSettings, (): AllSettings => ({
    hasClaudeKey: hasSecret('claudeApiKey'),
    hasDeepgramKey: hasSecret('deepgramApiKey'),
    hasElevenLabsKey: hasSecret('elevenLabsApiKey'),
    hasResume: hasSecret('resumeText'),
    hasJobDescription: hasSecret('jobDescriptionText'),
    ghostMode: getPref('ghostMode'),
    windowOpacity: getPref('windowOpacity'),
    alwaysOnTop: getPref('alwaysOnTop'),
    edgeHover: getPref('edgeHover'),
    clickThrough: getPref('clickThrough'),
    autoListen: getPref('autoListen'),
    autoScreen: getPref('autoScreen'),
    ttsEnabled: getPref('ttsEnabled'),
    contextMode: getPref('contextMode')
  }))

  // Janela
  ipcMain.handle(CH.hideWindow, () => windowControls.hide())
  ipcMain.handle(CH.minimizeWindow, () => windowControls.minimize())
  ipcMain.handle(CH.showWindow, () => windowControls.show())
  ipcMain.handle(CH.setOpacity, (_e, v: unknown) => setOpacity(Number(v)))
  ipcMain.handle(CH.setGhostMode, (_e, v: unknown) => setGhost(Boolean(v)))
  ipcMain.handle(CH.setClickThrough, (_e, v: unknown) => setClickThrough(Boolean(v)))
  ipcMain.handle(CH.setAlwaysOnTop, (_e, v: unknown) => windowControls.setAlwaysOnTop(Boolean(v)))

  // Persistência de conversas
  ipcMain.handle(CH.conversationsList, () => listConversations())
  ipcMain.handle(CH.conversationsLoad, (_e, id: unknown) => loadConversation(String(id ?? '')))
  ipcMain.handle(CH.conversationsSave, (_e, raw: unknown) => {
    const parsed = ConversationSchema.safeParse(raw)
    return parsed.success ? saveConversation(parsed.data) : false
  })
  ipcMain.handle(CH.conversationsDelete, (_e, id: unknown) =>
    deleteConversation(String(id ?? ''))
  )

  // Gate de relevância (Haiku) — usado pelo Auto-Ouvir p/ não acionar o
  // Opus a cada frase. Fail-open: sem chave ou payload ruim → deixa passar.
  ipcMain.handle(CH.chatRelevance, async (_e, raw: unknown): Promise<boolean> => {
    const parsed = RelevanceSchema.safeParse(raw)
    if (!parsed.success) return true
    const apiKey = getSecret('claudeApiKey')
    if (!apiKey) return true
    return classifyRelevant(apiKey, parsed.data.transcript)
  })

  // Chat seguro: a chave NUNCA vai ao renderer; payload validado com zod.
  ipcMain.on(CH.chatSend, async (event, raw: unknown) => {
    const cbs = bridge(event.sender)
    const parsed = ChatSendSchema.safeParse(raw)
    if (!parsed.success) {
      cbs.onError('⚠️ Requisição de chat inválida.')
      return
    }
    const apiKey = getSecret('claudeApiKey')
    if (!apiKey) {
      cbs.onError('⚠️ Nenhuma chave da Claude configurada. Abra as Configurações.')
      return
    }
    // Modo entrevista: resposta estruturada (card), sem streaming.
    if (parsed.data.contextMode === 'interview') {
      try {
        const profile = {
          resume: getSecret('resumeText'),
          jobDescription: getSecret('jobDescriptionText')
        }
        const card = await answerInterview(apiKey, parsed.data.messages, profile)
        if (!event.sender.isDestroyed()) event.sender.send(CH.chatCard, card)
        cbs.onDone(undefined)
      } catch (err) {
        cbs.onError(friendlyError(err))
      }
      return
    }
    await streamChat(apiKey, parsed.data.messages, parsed.data.contextMode, cbs)
  })

  ipcMain.on(CH.chatVision, async (event, raw: unknown) => {
    const cbs = bridge(event.sender)
    const parsed = VisionSchema.safeParse(raw)
    if (!parsed.success) {
      cbs.onError('⚠️ Requisição de visão inválida.')
      return
    }
    const apiKey = getSecret('claudeApiKey')
    if (!apiKey) {
      cbs.onError('⚠️ Nenhuma chave da Claude configurada. Abra as Configurações.')
      return
    }
    await streamVision(apiKey, parsed.data.imageBase64, parsed.data.contextMode, cbs)
  })
}
