import { describe, it, expect } from 'vitest'
import {
  ChatSendSchema,
  VisionSchema,
  ContextModeSchema,
  AllSettingsSchema,
  RelevanceSchema,
  InterviewCardSchema
} from '../src/shared/ipc'

describe('ipc contract schemas', () => {
  it('aceita um chat válido', () => {
    const r = ChatSendSchema.safeParse({
      messages: [{ role: 'user', content: 'oi' }],
      contextMode: 'general'
    })
    expect(r.success).toBe(true)
  })

  it('rejeita chat sem mensagens', () => {
    const r = ChatSendSchema.safeParse({ messages: [], contextMode: 'general' })
    expect(r.success).toBe(false)
  })

  it('rejeita contextMode inválido', () => {
    expect(ContextModeSchema.safeParse('xpto').success).toBe(false)
    expect(ContextModeSchema.safeParse('interview').success).toBe(true)
  })

  it('rejeita visão sem imagem', () => {
    expect(VisionSchema.safeParse({ imageBase64: '', contextMode: 'ead' }).success).toBe(false)
    expect(
      VisionSchema.safeParse({ imageBase64: 'abc', contextMode: 'ead' }).success
    ).toBe(true)
  })

  it('valida o payload do gate de relevância', () => {
    expect(RelevanceSchema.safeParse({ transcript: 'qual sua maior fraqueza?' }).success).toBe(true)
    expect(RelevanceSchema.safeParse({ transcript: '' }).success).toBe(false)
  })

  it('valida o card de entrevista', () => {
    expect(
      InterviewCardSchema.safeParse({ answer: 'a', keyPoint: 'b', transition: 'c' }).success
    ).toBe(true)
    expect(InterviewCardSchema.safeParse({ answer: 'a' }).success).toBe(false)
  })

  it('valida o shape de AllSettings', () => {
    const ok = AllSettingsSchema.safeParse({
      hasClaudeKey: true,
      hasDeepgramKey: false,
      hasElevenLabsKey: false,
      hasResume: false,
      hasJobDescription: false,
      ghostMode: false,
      windowOpacity: 1,
      alwaysOnTop: true,
      edgeHover: true,
      clickThrough: false,
      autoListen: false,
      autoScreen: false,
      ttsEnabled: false,
      contextMode: 'general'
    })
    expect(ok.success).toBe(true)
  })
})
