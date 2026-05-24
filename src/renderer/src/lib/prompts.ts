import type { ContextMode } from '../../../shared/ipc'

export const CONTEXT_LABEL: Record<ContextMode, string> = {
  general: 'Geral',
  interview: 'Entrevista',
  ead: 'EAD',
  meeting: 'Reunião'
}

export interface QuickPrompt {
  label: string
  icon: string
  prompt: string
}

export const QUICK_PROMPTS: QuickPrompt[] = [
  { label: 'Resumir', icon: 'wand', prompt: 'Resuma em bullet points o seguinte:\n\n' },
  { label: 'Entrevista', icon: 'brain', prompt: 'Estou em entrevista. A pergunta foi:\n\n' },
  { label: 'Explicar', icon: 'zap', prompt: 'Explique de forma simples:\n\n' },
  { label: 'Responder', icon: 'send', prompt: 'Me ajude a responder:\n\n' },
  { label: 'Estratégia', icon: 'shield', prompt: 'Me dê uma estratégia rápida para:\n\n' }
]
