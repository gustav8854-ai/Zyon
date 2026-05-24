import Anthropic from '@anthropic-ai/sdk'
import {
  InterviewCardSchema,
  type ChatMessage,
  type ContextMode,
  type ChatUsage,
  type InterviewCard
} from '../shared/ipc'

export const MODEL = 'claude-opus-4-7'
const GATE_MODEL = 'claude-haiku-4-5'
// Esforço do Opus: 'medium' equilibra latência x qualidade num copiloto
// que já é instruído a responder curto. Ajuste fino fácil aqui.
const ANSWER_EFFORT = 'medium' as const

export const SYSTEM_PROMPTS: Record<ContextMode, string> = {
  general: `Você é o Zyon Copilot, assistente de IA premium e discreto. Responda SEMPRE em português do Brasil. Seja direto e conciso — o usuário precisa ler rapidamente. Use bullet points para listas. Priorize a informação mais útil primeiro. Nunca use introduções como "Claro!" ou "Certamente!".`,
  interview: `Você é o Zyon Copilot em MODO ENTREVISTA. O usuário está em uma entrevista de emprego agora. Analise o que foi perguntado e forneça: 1) A resposta ideal em 2-3 frases curtas que o usuário pode adaptar, 2) Um ponto-chave para destacar, 3) Uma palavra de transição natural. Seja extremamente conciso. Responda em português do Brasil.`,
  ead: `Você é o Zyon Copilot em MODO EAD. O usuário está estudando. Quando receber texto de material didático, faça: resumo em bullet points, destaque os conceitos mais importantes, crie 2-3 perguntas de revisão. Se for vídeo transcrito, extraia os pontos-chave. Responda em português do Brasil.`,
  meeting: `Você é o Zyon Copilot em MODO REUNIÃO. Analise o contexto da reunião e ajude com: pontos de ação sugeridos, respostas a perguntas, sugestões de contribuição, alertas sobre pontos importantes. Seja breve e direto. Responda em português do Brasil.`
}

interface StreamCallbacks {
  onToken: (delta: string) => void
  onDone: (usage: ChatUsage) => void
  onError: (message: string) => void
}

function systemBlocks(contextMode: ContextMode) {
  return [
    {
      type: 'text' as const,
      text: SYSTEM_PROMPTS[contextMode] ?? SYSTEM_PROMPTS.general,
      cache_control: { type: 'ephemeral' as const }
    }
  ]
}

type MessageParam = Anthropic.MessageParam

async function runStream(
  apiKey: string,
  system: ReturnType<typeof systemBlocks>,
  messages: MessageParam[],
  maxTokens: number,
  cbs: StreamCallbacks
): Promise<void> {
  try {
    const client = new Anthropic({ apiKey })
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages,
      // Cacheia automaticamente o último bloco cacheável (prefixo da conversa
      // cresce a cada turno → leituras de cache reduzem latência e custo).
      cache_control: { type: 'ephemeral' },
      output_config: { effort: ANSWER_EFFORT }
    })
    stream.on('text', (delta: string) => cbs.onToken(delta))
    const finalMessage = await stream.finalMessage()
    cbs.onDone(finalMessage.usage)
  } catch (err) {
    cbs.onError(friendlyError(err))
  }
}

export function streamChat(
  apiKey: string,
  messages: ChatMessage[],
  contextMode: ContextMode,
  cbs: StreamCallbacks
): Promise<void> {
  return runStream(apiKey, systemBlocks(contextMode), messages as MessageParam[], 4096, cbs)
}

export function streamVision(
  apiKey: string,
  imageBase64: string,
  contextMode: ContextMode,
  cbs: StreamCallbacks
): Promise<void> {
  const messages: MessageParam[] = [
    {
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 }
        },
        {
          type: 'text',
          text: 'Analise o que está nessa tela. Se for conteúdo educacional, resuma os pontos principais em bullet points. Se for reunião, identifique o contexto. Se for e-mail/mensagem, sugira uma resposta. Seja breve.'
        }
      ]
    }
  ]
  return runStream(apiKey, systemBlocks(contextMode), messages, 2048, cbs)
}

const INTERVIEW_CARD_SYSTEM = `Você é o Zyon Copilot em MODO ENTREVISTA, ao vivo. O usuário está numa entrevista de emprego AGORA. Responda em português do Brasil, de forma extremamente concisa e acionável. Gere um objeto com:
- "answer": a resposta ideal em 2-3 frases curtas, pronta para o usuário falar/adaptar.
- "keyPoint": um único ponto-chave para destacar (uma frase).
- "transition": uma frase de transição natural para encerrar com confiança.
Não inclua rótulos nem markdown dentro dos campos.`

export interface InterviewProfile {
  resume?: string
  jobDescription?: string
}

function buildInterviewSystem(profile?: InterviewProfile): string {
  let text = INTERVIEW_CARD_SYSTEM
  const r = profile?.resume?.trim()
  const j = profile?.jobDescription?.trim()
  if (r || j) {
    text += '\n\nCONTEXTO DO CANDIDATO (use para personalizar e fundamentar — nunca invente fatos):\n'
    if (r) text += `\n--- CURRÍCULO ---\n${r}\n`
    if (j) text += `\n--- VAGA ALMEJADA ---\n${j}\n`
    text +=
      '\nAs respostas devem soar como vindas DESTE candidato para ESTA vaga, citando experiências reais do currículo quando ajudar. Se a pergunta tocar em algo fora do currículo, seja honesto.'
  }
  return text
}

// Modo entrevista: resposta ESTRUTURADA (renderizada como card). Não faz
// streaming — uma chamada curta e estruturada é mais útil ao vivo.
export async function answerInterview(
  apiKey: string,
  messages: ChatMessage[],
  profile?: InterviewProfile
): Promise<InterviewCard> {
  const client = new Anthropic({ apiKey })
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: 900,
    system: [
      { type: 'text', text: buildInterviewSystem(profile), cache_control: { type: 'ephemeral' } }
    ],
    messages: messages as Anthropic.MessageParam[],
    cache_control: { type: 'ephemeral' },
    output_config: {
      effort: ANSWER_EFFORT,
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          properties: {
            answer: { type: 'string' },
            keyPoint: { type: 'string' },
            transition: { type: 'string' }
          },
          required: ['answer', 'keyPoint', 'transition'],
          additionalProperties: false
        }
      }
    }
  })
  const tb = r.content.find((b): b is Anthropic.TextBlock => b.type === 'text')
  return InterviewCardSchema.parse(JSON.parse(tb?.text ?? '{}'))
}

const RELEVANCE_SYSTEM = `Você é um filtro de relevância de um copiloto de reunião/entrevista. Receberá um trecho transcrito de fala. Responda APENAS com "SIM" se for uma pergunta direta ou um ponto importante que mereça uma resposta/orientação imediata. Responda APENAS com "NAO" se for ruído, saudação, conversa irrelevante, preenchimento ou frase incompleta. Não explique.`

// Gate barato/rápido (Haiku) p/ o fluxo Auto-Ouvir: evita acionar o Opus
// a cada frase da reunião. Fail-open: se o gate falhar, deixa passar.
export async function classifyRelevant(apiKey: string, transcript: string): Promise<boolean> {
  try {
    const client = new Anthropic({ apiKey })
    const r = await client.messages.create({
      model: GATE_MODEL,
      max_tokens: 5,
      system: RELEVANCE_SYSTEM,
      messages: [{ role: 'user', content: transcript }]
    })
    const tb = r.content.find((b): b is Anthropic.TextBlock => b.type === 'text')
    return /sim/i.test(tb?.text ?? '')
  } catch {
    return true
  }
}

export function friendlyError(err: unknown): string {
  const anyErr = err as { message?: unknown; type?: unknown; error?: { error?: { type?: unknown } } }
  const msg = (anyErr?.message ? String(anyErr.message) : '').toLowerCase()
  const type = anyErr?.type ?? anyErr?.error?.error?.type
  const isCreditIssue =
    type === 'billing_error' ||
    /credit balance|plans & billing|billing|insufficient.*quota|payment/.test(msg)

  if (err instanceof Anthropic.AuthenticationError) {
    return '⚠️ Chave da API inválida ou expirada. Abra as Configurações e cole uma chave válida — ela começa com "sk-ant-".'
  }
  if (isCreditIssue) {
    return '⚠️ Sua conta Anthropic está sem créditos. Acesse console.anthropic.com → "Plans & Billing" e adicione créditos; depois tente novamente.'
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return '⚠️ Esta chave não tem permissão para usar o modelo. Verifique o plano/limites da sua conta em console.anthropic.com.'
  }
  if (err instanceof Anthropic.RateLimitError) {
    return '⚠️ Muitas requisições em pouco tempo (limite da API). Aguarde alguns segundos e tente de novo.'
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return '⚠️ Sem conexão com a Claude. Verifique sua internet e tente novamente.'
  }
  if (err instanceof Anthropic.BadRequestError) {
    return `⚠️ Requisição inválida: ${anyErr?.message ?? 'verifique os dados e tente de novo.'}`
  }
  return `⚠️ ${anyErr?.message ?? 'Erro inesperado ao falar com a Claude. Tente novamente.'}`
}
