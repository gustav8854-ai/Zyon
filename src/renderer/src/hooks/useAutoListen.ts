import { useCallback, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import { captureConversationStream, type ConversationStream } from '../lib/audio'

// Auto-Ouvir (Deepgram). Captura a CONVERSA INTEIRA: seu microfone + o
// áudio do sistema (o interlocutor). Chave buscada sob demanda no main.
export function useAutoListen(sendMessage: (text?: string) => void) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const convRef = useRef<ConversationStream | null>(null)

  const stopAutoListen = useCallback(() => {
    mediaRecorderRef.current?.stop()
    socketRef.current?.close()
    convRef.current?.stop()
    mediaRecorderRef.current = null
    socketRef.current = null
    convRef.current = null
    useStore.getState().setTranscript(false, '')
  }, [])

  const startAutoListen = useCallback(async () => {
    const apiKey = await window.electron.getDeepgramKey()
    if (!apiKey) {
      alert('Configure a chave Deepgram nas Configurações para usar o Auto-Ouvir.')
      useStore.getState().setAutoListen(false)
      return
    }
    try {
      const conv = await captureConversationStream()
      convRef.current = conv
      if (conv.source === 'mic') {
        console.warn('[Auto-Ouvir] Áudio do sistema indisponível — usando só o microfone.')
      }
      const socket = new WebSocket(
        'wss://api.deepgram.com/v1/listen?language=pt-BR&model=nova-3&punctuate=true&interim_results=true',
        ['token', apiKey]
      )
      socketRef.current = socket
      socket.onopen = () => {
        const recorder = new MediaRecorder(conv.stream, { mimeType: 'audio/webm' })
        mediaRecorderRef.current = recorder
        recorder.ondataavailable = (e) => {
          if (socket.readyState === WebSocket.OPEN && e.data.size > 0) socket.send(e.data)
        }
        recorder.start(250)
        useStore.getState().setTranscript(true, '')
      }
      socket.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data as string)
          const transcript: string | undefined = data.channel?.alternatives?.[0]?.transcript
          if (transcript) {
            useStore.getState().setTranscript(true, transcript)
            if (data.is_final && transcript.trim().length > 15) {
              const finalText = transcript.trim()
              useStore.getState().setTranscript(true, '')
              // Gate de relevância (Haiku) antes de acionar o Opus: filtra
              // ruído/conversa irrelevante da reunião. Fail-open no main.
              window.electron.relevanceGate(finalText).then((relevant) => {
                if (relevant) {
                  sendMessage(
                    `[Transcrição automática da conversa]\n"${finalText}"\n\nResponda com orientação rápida para o que foi dito.`
                  )
                }
              })
            }
          }
        } catch {
          /* frame não-JSON do Deepgram — ignora */
        }
      }
      socket.onerror = () => stopAutoListen()
    } catch (err) {
      console.error('Captura de áudio:', err)
      useStore.getState().setAutoListen(false)
    }
  }, [sendMessage, stopAutoListen])

  const toggleAutoListen = useCallback(async () => {
    const next = !useStore.getState().autoListen
    useStore.getState().setAutoListen(next)
    window.electron.setSetting('autoListen', next)
    if (next) await startAutoListen()
    else stopAutoListen()
  }, [startAutoListen, stopAutoListen])

  useEffect(() => stopAutoListen, [stopAutoListen])

  return { toggleAutoListen, stopAutoListen }
}
