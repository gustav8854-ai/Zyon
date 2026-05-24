import { useEffect } from 'react'
import { useStore } from '../store/useStore'

/** Atalhos globais da janela: Ctrl/⌘+K abre a palette; Esc fecha overlays. */
export function useGlobalHotkeys(): void {
  const setPaletteOpen = useStore((s) => s.setPaletteOpen)
  const setHistoryOpen = useStore((s) => s.setHistoryOpen)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(!useStore.getState().paletteOpen)
        return
      }
      if (e.key === 'Escape') {
        const s = useStore.getState()
        if (s.paletteOpen) {
          setPaletteOpen(false)
        } else if (s.historyOpen) {
          setHistoryOpen(false)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPaletteOpen, setHistoryOpen])
}
