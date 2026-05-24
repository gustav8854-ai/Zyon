import { useCallback, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import { speakText } from '../lib/tts'
import type { ChatMessage } from '../../../shared/ipc'

export function useChat() {
  const pendingAidRef = useRef<number | null>(null)
  const bufferRef = useRef('')
  const rafRef = useRef<number | null>(null)
  const fullTextRef = useRef('')

  const flushBuffer = useCallback(() => {
    rafRef.current = null
    if (!bufferRef.current) return
    const chunk = bufferRef.current
    bufferRef.current = ''
    const aid = pendingAidRef.current
    if (aid != null) useStore.getState().appendToMessage(aid, chunk)
  }, [])

  useEffect(() => {
    const offToken = window.electron.onChatToken((delta) => {
      fullTextRef.current += delta
      bufferRef.current += delta
      if (rafRef.current == null) rafRef.current = requestAnimationFrame(flushBuffer)
    })
    const offCard = window.electron.onChatCard((card) => {
      const aid = pendingAidRef.current
      if (aid != null) useStore.getState().patchMessage(aid, { card, streaming: false })
    })
    const offDone = window.electron.onChatDone(() => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      flushBuffer()
      const { patchMessage, setLoading, setStatus, ttsEnabled } = useStore.getState()
      const aid = pendingAidRef.current
      if (aid != null) patchMessage(aid, { streaming: false })
      setLoading(false)
      setStatus('ready')
      const full = fullTextRef.current
      fullTextRef.current = ''
      if (ttsEnabled && full) speakText(full)
    })
    const offError = window.electron.onChatError((message) => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      flushBuffer()
      const { patchMessage, setLoading, setStatus } = useStore.getState()
      const aid = pendingAidRef.current
      if (aid != null) patchMessage(aid, { content: message, streaming: false, error: true })
      setLoading(false)
      setStatus('error')
      setTimeout(() => useStore.getState().setStatus('ready'), 3000)
      fullTextRef.current = ''
    })
    return () => {
      offToken()
      offCard()
      offDone()
      offError()
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [flushBuffer])

  const sendMessage = useCallback((overrideText?: string) => {
    const s = useStore.getState()
    const text = (overrideText ?? s.input).trim()
    if (!text || s.isLoading) return

    const uid = Date.now()
    const aid = uid + 1
    const history: ChatMessage[] = s.messages
      .filter((m) => m.content && !m.error)
      .map((m) => ({ role: m.role, content: m.content }))
    history.push({ role: 'user', content: text })

    s.addMessages([
      { id: uid, role: 'user', content: text },
      { id: aid, role: 'assistant', content: '', streaming: true }
    ])
    s.setInput('')
    s.setLoading(true)
    s.setStatus('processing')
    pendingAidRef.current = aid
    fullTextRef.current = ''
    bufferRef.current = ''
    window.electron.sendChat({ messages: history, contextMode: s.contextMode })
  }, [])

  const sendScreenshot = useCallback((base64: string) => {
    const s = useStore.getState()
    if (s.isLoading) return
    const uid = Date.now()
    const aid = uid + 1
    s.addMessages([
      { id: uid, role: 'user', content: '[Captura de tela automática]', isAuto: true },
      { id: aid, role: 'assistant', content: '', streaming: true }
    ])
    s.setLoading(true)
    s.setStatus('processing')
    pendingAidRef.current = aid
    fullTextRef.current = ''
    bufferRef.current = ''
    window.electron.sendVision({ imageBase64: base64, contextMode: s.contextMode })
  }, [])

  return { sendMessage, sendScreenshot }
}
