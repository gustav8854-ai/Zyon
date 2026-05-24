import { describe, it, expect } from 'vitest'
import { friendlyError } from '../src/main/claude'

describe('friendlyError', () => {
  it('detecta conta sem crédito pela mensagem', () => {
    const msg = friendlyError({ message: 'Your credit balance is too low to access the API' })
    expect(msg).toContain('sem créditos')
  })

  it('detecta billing_error pelo type', () => {
    const msg = friendlyError({ type: 'billing_error', message: 'x' })
    expect(msg).toContain('sem créditos')
  })

  it('repassa mensagem genérica com prefixo de alerta', () => {
    expect(friendlyError({ message: 'boom' })).toBe('⚠️ boom')
  })

  it('tem fallback para erro desconhecido', () => {
    expect(friendlyError({})).toContain('Erro inesperado')
  })
})
