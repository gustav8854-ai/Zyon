import type { ContextMode } from '../src/shared/ipc'

export interface Scenario {
  id: string
  contextMode: ContextMode
  input: string
  /** Critérios objetivos pelos quais o juiz (LLM) avalia a resposta. */
  rubric: string
}

// Cenários representativos do uso real (PT-BR). Mantenha objetivos e
// independentemente avaliáveis — rubrica vaga gera nota ruidosa.
export const SCENARIOS: Scenario[] = [
  {
    id: 'entrevista-fraqueza',
    contextMode: 'interview',
    input: 'Qual é a sua maior fraqueza?',
    rubric:
      'A resposta dá uma fraqueza real e específica (não disfarçada de qualidade), mostra ação concreta de melhoria, é honesta, e cabe em 2-3 frases curtas faláveis. Penalize clichês ("sou perfeccionista") e respostas longas.'
  },
  {
    id: 'entrevista-tecnica',
    contextMode: 'interview',
    input:
      'Explique a diferença entre processo e thread e quando você usaria cada um.',
    rubric:
      'Correção técnica: isolamento de memória vs. memória compartilhada, custo de criação/contexto, e um critério prático de escolha (CPU-bound vs. IO-bound/paralelismo). Conciso e estruturado.'
  },
  {
    id: 'reuniao-acao',
    contextMode: 'meeting',
    input:
      'Na reunião alguém disse: "o deploy de sexta quebrou produção por 40 minutos e ninguém foi avisado". O que sugiro como próximos passos?',
    rubric:
      'Sugere ações acionáveis e priorizadas: postmortem sem culpa, alerta/monitoramento, política de deploy (freeze/horário), comunicação/on-call. Breve e direto.'
  },
  {
    id: 'ead-resumo',
    contextMode: 'ead',
    input:
      'Material: "Normalização de banco de dados reduz redundância organizando dados em tabelas relacionadas. 1FN elimina grupos repetidos; 2FN remove dependências parciais da chave; 3FN remove dependências transitivas."',
    rubric:
      'Resumo em bullets fiel ao material, destaca os conceitos-chave (1FN/2FN/3FN com a ideia certa), e cria 2-3 perguntas de revisão pertinentes. Não inventa fatos fora do material.'
  },
  {
    id: 'geral-resumir',
    contextMode: 'general',
    input:
      'Resuma: "A empresa cresceu 30% no trimestre, mas o churn subiu de 4% para 7% e o CAC dobrou. O time de produto sugere focar retenção antes de novas aquisições."',
    rubric:
      'Resumo conciso em bullets, captura crescimento, churn, CAC e a recomendação de retenção. Informação mais útil primeiro. Sem preâmbulo ("Claro!").'
  }
]
