import { useRef } from 'react'
import { useStore } from '../store/useStore'
import { TopBar } from '../components/TopBar'
import { StealthBanner } from '../components/StealthBanner'
import { CaptureBar } from '../components/CaptureBar'
import { QuickBar } from '../components/QuickBar'
import { MessageList } from '../components/MessageList'
import { InputArea } from '../components/InputArea'
import { HistoryDrawer } from '../components/HistoryDrawer'

export function Chat({
  sendMessage,
  toggleAutoListen,
  toggleAutoScreen
}: {
  sendMessage: (text?: string) => void
  toggleAutoListen: () => void
  toggleAutoScreen: () => void
}) {
  const setView = useStore((s) => s.setView)
  const setInput = useStore((s) => s.setInput)
  const transcriptBuffer = useStore((s) => s.transcriptBuffer)
  const historyOpen = useStore((s) => s.historyOpen)
  const setHistoryOpen = useStore((s) => s.setHistoryOpen)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  return (
    <div className="screen chat-screen">
      <TopBar
        onOpenSettings={() => setView('settings')}
        onOpenHistory={() => setHistoryOpen(true)}
      />
      <StealthBanner />
      <CaptureBar onToggleAutoListen={toggleAutoListen} onToggleAutoScreen={toggleAutoScreen} />
      <QuickBar
        onPick={(prompt) => {
          setInput(prompt)
          textareaRef.current?.focus()
        }}
      />
      {transcriptBuffer && (
        <div className="transcript-bar">
          <div className="wave-mini inline">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className="transcript-text">"{transcriptBuffer}"</span>
        </div>
      )}
      <MessageList />
      <InputArea textareaRef={textareaRef} onSend={() => sendMessage()} />
      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </div>
  )
}
