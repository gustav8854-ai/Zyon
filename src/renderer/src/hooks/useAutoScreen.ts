import { useCallback, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'

// Ler Tela: captura periódica → visão (Claude no main).
export function useAutoScreen(sendScreenshot: (base64: string) => void) {
  const intervalRef = useRef<number | null>(null)

  const stopAutoScreen = useCallback(() => {
    if (intervalRef.current != null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startAutoScreen = useCallback(() => {
    intervalRef.current = window.setInterval(async () => {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: 1280, height: 720 }
        })
        const video = document.createElement('video')
        video.srcObject = stream
        await video.play()
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        canvas.getContext('2d')?.drawImage(video, 0, 0)
        stream.getTracks().forEach((t) => t.stop())
        const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1]
        if (base64) sendScreenshot(base64)
      } catch {
        /* usuário negou a captura ou cancelou — ignora este ciclo */
      }
    }, 8000)
  }, [sendScreenshot])

  const toggleAutoScreen = useCallback(() => {
    const next = !useStore.getState().autoScreen
    useStore.getState().setAutoScreen(next)
    window.electron.setSetting('autoScreen', next)
    if (next) startAutoScreen()
    else stopAutoScreen()
  }, [startAutoScreen, stopAutoScreen])

  useEffect(() => stopAutoScreen, [stopAutoScreen])

  return { toggleAutoScreen, stopAutoScreen }
}
