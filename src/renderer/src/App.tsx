import { useStore } from './store/useStore'
import { useBootstrap } from './hooks/useBootstrap'
import { useChat } from './hooks/useChat'
import { useAutoListen } from './hooks/useAutoListen'
import { useAutoScreen } from './hooks/useAutoScreen'
import { useConversationAutosave } from './hooks/useConversationAutosave'
import { useGlobalHotkeys } from './hooks/useGlobalHotkeys'
import { ErrorBoundary } from './components/ErrorBoundary'
import { CommandPalette } from './components/CommandPalette'
import { Loading } from './views/Loading'
import { Setup } from './views/Setup'
import { Settings } from './views/Settings'
import { Chat } from './views/Chat'

export default function App() {
  useBootstrap()
  useGlobalHotkeys()
  useConversationAutosave()
  const { sendMessage, sendScreenshot } = useChat()
  const { toggleAutoListen } = useAutoListen(sendMessage)
  const { toggleAutoScreen } = useAutoScreen(sendScreenshot)
  const view = useStore((s) => s.view)

  return (
    <ErrorBoundary>
      {view === 'loading' && <Loading />}
      {view === 'setup' && <Setup />}
      {view === 'settings' && <Settings />}
      {view === 'chat' && (
        <Chat
          sendMessage={sendMessage}
          toggleAutoListen={toggleAutoListen}
          toggleAutoScreen={toggleAutoScreen}
        />
      )}
      <CommandPalette />
    </ErrorBoundary>
  )
}
