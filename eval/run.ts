/**
 * Harness de evals do Zyon Copilot — "evals antes de afirmações".
 *
 * Mede, com a Claude REAL, em cenários representativos: latência, tokens
 * (incl. cache) e qualidade (LLM-as-judge com rubrica e saída estruturada).
 * Usa os MESMOS system prompts/modelo de produção (importados de claude.ts),
 * para avaliar o produto real, não uma cópia.
 *
 * Uso:  ANTHROPIC_API_KEY=sk-ant-...  npm run eval
 * Sem a variável de ambiente, sai 0 com instruções (não falha o CI).
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { SYSTEM_PROMPTS, MODEL } from '../src/main/claude'
import { SCENARIOS, type Scenario } from './scenarios'

const apiKey = process.env.ANTHROPIC_API_KEY
if (!apiKey) {
  console.log('\n[eval] ANTHROPIC_API_KEY não definida — pulando (sem custo).')
  console.log('[eval] Rode com:  ANTHROPIC_API_KEY=sk-ant-... npm run eval\n')
  process.exit(0)
}

const client = new Anthropic({ apiKey })

const INTERVIEW_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    keyPoint: { type: 'string' },
    transition: { type: 'string' }
  },
  required: ['answer', 'keyPoint', 'transition'],
  additionalProperties: false
} as const

const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'integer' },
    justification: { type: 'string' }
  },
  required: ['score', 'justification'],
  additionalProperties: false
} as const

interface Usage {
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens?: number | null
  cache_creation_input_tokens?: number | null
}

function firstText(content: Anthropic.ContentBlock[]): string {
  const tb = content.find((b): b is Anthropic.TextBlock => b.type === 'text')
  return tb?.text ?? ''
}

async function produce(s: Scenario): Promise<{ text: string; latencyMs: number; usage: Usage }> {
  const system = [
    { type: 'text' as const, text: SYSTEM_PROMPTS[s.contextMode], cache_control: { type: 'ephemeral' as const } }
  ]
  const t0 = performance.now()
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: s.contextMode === 'interview' ? 900 : 1024,
    system,
    messages: [{ role: 'user', content: s.input }],
    cache_control: { type: 'ephemeral' },
    output_config: {
      effort: 'medium',
      ...(s.contextMode === 'interview'
        ? { format: { type: 'json_schema' as const, schema: INTERVIEW_SCHEMA } }
        : {})
    }
  })
  const latencyMs = Math.round(performance.now() - t0)
  const raw = firstText(resp.content)
  let text = raw
  if (s.contextMode === 'interview') {
    try {
      const c = JSON.parse(raw) as { answer: string; keyPoint: string; transition: string }
      text = `Resposta: ${c.answer}\nPonto-chave: ${c.keyPoint}\nTransição: ${c.transition}`
    } catch {
      /* mantém raw se não parsear */
    }
  }
  return { text, latencyMs, usage: resp.usage as unknown as Usage }
}

async function judge(s: Scenario, answer: string): Promise<{ score: number; justification: string }> {
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 500,
    system:
      'Você é um avaliador rigoroso e imparcial. Dê uma nota de 1 a 5 (5 = excelente) para a RESPOSTA, segundo a RUBRICA. Seja exigente: 5 só para respostas que cumprem integralmente a rubrica.',
    messages: [
      {
        role: 'user',
        content: `PERGUNTA/ENTRADA:\n${s.input}\n\nRUBRICA:\n${s.rubric}\n\nRESPOSTA:\n${answer}`
      }
    ],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: JUDGE_SCHEMA } }
  })
  const parsed = JSON.parse(firstText(resp.content)) as { score: number; justification: string }
  return parsed
}

interface Result {
  id: string
  contextMode: string
  score: number
  pass: boolean
  latencyMs: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  justification: string
}

async function main(): Promise<void> {
  const results: Result[] = []
  for (const s of SCENARIOS) {
    process.stdout.write(`• ${s.id} … `)
    try {
      const { text, latencyMs, usage } = await produce(s)
      const { score, justification } = await judge(s, text)
      const r: Result = {
        id: s.id,
        contextMode: s.contextMode,
        score,
        pass: score >= 4,
        latencyMs,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        cacheReadTokens: usage.cache_read_input_tokens ?? 0,
        justification
      }
      results.push(r)
      console.log(`nota ${score}/5  ${latencyMs}ms`)
    } catch (err) {
      console.log(`ERRO: ${(err as Error).message}`)
      results.push({
        id: s.id,
        contextMode: s.contextMode,
        score: 0,
        pass: false,
        latencyMs: -1,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        justification: `erro: ${(err as Error).message}`
      })
    }
  }

  const ok = results.filter((r) => r.score > 0)
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
  const summary = {
    timestamp: new Date().toISOString(),
    model: MODEL,
    scenarios: results.length,
    passRate: results.filter((r) => r.pass).length / results.length,
    avgScore: +avg(ok.map((r) => r.score)).toFixed(2),
    avgLatencyMs: Math.round(avg(ok.map((r) => r.latencyMs))),
    avgOutputTokens: Math.round(avg(ok.map((r) => r.outputTokens))),
    results
  }

  const dir = join(process.cwd(), 'eval', 'reports')
  mkdirSync(dir, { recursive: true })
  const stamp = summary.timestamp.replace(/[:.]/g, '-')
  writeFileSync(join(dir, `report-${stamp}.json`), JSON.stringify(summary, null, 2))
  writeFileSync(join(process.cwd(), 'eval', 'baseline.json'), JSON.stringify(summary, null, 2))

  console.log('\n── Resumo ─────────────────────────────')
  console.table(
    results.map((r) => ({
      cenário: r.id,
      modo: r.contextMode,
      nota: `${r.score}/5`,
      passou: r.pass ? '✓' : '✗',
      latência: r.latencyMs >= 0 ? `${r.latencyMs}ms` : 'erro',
      out_tok: r.outputTokens
    }))
  )
  console.log(
    `Pass rate: ${(summary.passRate * 100).toFixed(0)}%  |  Nota média: ${summary.avgScore}/5  |  ` +
      `Latência média: ${summary.avgLatencyMs}ms  |  Tokens saída médios: ${summary.avgOutputTokens}`
  )
  console.log('Relatório salvo em eval/reports/ e eval/baseline.json\n')
  process.exit(summary.passRate >= 0.8 ? 0 : 1)
}

main().catch((err) => {
  console.error('[eval] falha:', err)
  process.exit(1)
})
