import { useEffect } from 'react'
import { useStore, type Message } from '../store/useStore'

// Carrega settings na inicialização e assina eventos do main (ghost/opacity).
export function useBootstrap(): void {
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!window.electron) {
        useStore.getState().setView('setup')
        return
      }
      const s = await window.electron.getAllSettings()
      if (cancelled) return
      const st = useStore.getState()
      st.setFlags({
        hasClaudeKey: s.hasClaudeKey,
        hasDeepgramKey: s.hasDeepgramKey,
        hasElevenLabsKey: s.hasElevenLabsKey,
        hasResume: s.hasResume,
        hasJobDescription: s.hasJobDescription
      })
      st.setGhostMode(s.ghostMode)
      st.setClickThrough(s.clickThrough)
      st.setOpacity(s.windowOpacity)
      st.setAutoListen(s.autoListen)
      st.setAutoScreen(s.autoScreen)
      st.setTtsEnabled(s.ttsEnabled)
      st.setContextMode(s.contextMode)

      // Carrega lista de conversas e retoma a mais recente.
      if (s.hasClaudeKey) {
        const list = await window.electron.listConversations()
        if (cancelled) return
        st.setConversations(list)
        const head = list[0]
        if (head) {
          const recent = await window.electron.loadConversation(head.id)
          if (recent && !cancelled) {
            st.setMessages(recent.messages as Message[])
            st.setContextMode(recent.contextMode)
            st.setActiveConversationId(recent.id)
          }
        }
      }
      st.setView(s.hasClaudeKey ? 'chat' : 'setup')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!window.electron) return
    window.electron.onGhostModeChanged((v) => useStore.getState().setGhostMode(v))
    window.electron.onOpacityChanged((v) => useStore.getState().setOpacity(v))
    window.electron.onClickThroughChanged((v) => useStore.getState().setClickThrough(v))
    return () => {
      window.electron.removeAllListeners('ghost-mode-changed')
      window.electron.removeAllListeners('opacity-changed')
      window.electron.removeAllListeners('click-through-changed')
    }
  }, [])
}
