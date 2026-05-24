import { useEffect, type RefObject } from 'react'

const MAX_HEIGHT = 160

export function useAutosizeTextarea(
  ref: RefObject<HTMLTextAreaElement>,
  value: string
): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, MAX_HEIGHT) + 'px'
  }, [ref, value])
}
