import { useStore } from '../store/useStore'
import type { ContextMode } from '../../../shared/ipc'

export function toggleGhost(): void {
  const s = useStore.getState()
  const next = !s.ghostMode
  s.setGhostMode(next)
  window.electron.setGhostMode(next)
}

export function toggleClickThrough(): void {
  const s = useStore.getState()
  const next = !s.clickThrough
  s.setClickThrough(next)
  window.electron.setClickThrough(next)
}

export function changeOpacity(value: number): void {
  useStore.getState().setOpacity(value)
  window.electron.setOpacity(value)
}

export function changeContext(mode: ContextMode): void {
  useStore.getState().setContextMode(mode)
  window.electron.setSetting('contextMode', mode)
}

export function toggleTts(): void {
  const s = useStore.getState()
  const next = !s.ttsEnabled
  s.setTtsEnabled(next)
  window.electron.setSetting('ttsEnabled', next)
}
