import { describe, it, expect, beforeEach } from 'vitest'
import { useStore } from '../src/renderer/src/store/useStore'

describe('useStore', () => {
  beforeEach(() => {
    useStore.setState({ messages: [], view: 'loading', input: '' })
  })

  it('adiciona e faz append em mensagens', () => {
    const s = useStore.getState()
    s.addMessages([
      { id: 1, role: 'user', content: 'oi' },
      { id: 2, role: 'assistant', content: '', streaming: true }
    ])
    useStore.getState().appendToMessage(2, 'olá')
    useStore.getState().appendToMessage(2, ' mundo')
    const m = useStore.getState().messages.find((x) => x.id === 2)
    expect(m?.content).toBe('olá mundo')
  })

  it('patchMessage atualiza flags', () => {
    useStore.getState().addMessages([{ id: 3, role: 'assistant', content: 'x', streaming: true }])
    useStore.getState().patchMessage(3, { streaming: false, error: true })
    const m = useStore.getState().messages.find((x) => x.id === 3)
    expect(m?.streaming).toBe(false)
    expect(m?.error).toBe(true)
  })

  it('clearMessages esvazia e setView troca', () => {
    useStore.getState().addMessages([{ id: 4, role: 'user', content: 'a' }])
    useStore.getState().clearMessages()
    expect(useStore.getState().messages).toHaveLength(0)
    useStore.getState().setView('chat')
    expect(useStore.getState().view).toBe('chat')
  })
})
