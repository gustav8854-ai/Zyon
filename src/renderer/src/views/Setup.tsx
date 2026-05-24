import { useState } from 'react'
import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { Logo } from '../lib/Logo'

export function Setup() {
  const setView = useStore((s) => s.setView)
  const setFlags = useStore((s) => s.setFlags)
  const [claudeApiKey, setClaude] = useState('')
  const [deepgramApiKey, setDeepgram] = useState('')
  const [elevenLabsApiKey, setEleven] = useState('')

  const save = async () => {
    if (claudeApiKey) await window.electron.setApiKey(claudeApiKey)
    if (deepgramApiKey) await window.electron.setDeepgramKey(deepgramApiKey)
    if (elevenLabsApiKey) await window.electron.setElevenLabsKey(elevenLabsApiKey)
    const s = await window.electron.getAllSettings()
    setFlags({
      hasClaudeKey: s.hasClaudeKey,
      hasDeepgramKey: s.hasDeepgramKey,
      hasElevenLabsKey: s.hasElevenLabsKey,
      hasResume: s.hasResume,
      hasJobDescription: s.hasJobDescription
    })
    setView('chat')
  }

  return (
    <div className="screen setup-screen">
      <div className="setup-card">
        <div className="setup-brand">
          <Logo size={42} />
          <div>
            <div className="brand-name">Zyon Copilot</div>
            <div className="brand-sub">Assistente de IA em Tempo Real</div>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">
            <Ico name="key" size={12} /> Chave API Claude <span className="required">*</span>
          </label>
          <input
            type="password"
            className="field-input"
            placeholder="sk-ant-api03-..."
            value={claudeApiKey}
            onChange={(e) => setClaude(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            autoFocus
          />
          <div className="field-hint">Obtenha em console.anthropic.com · Obrigatório</div>
        </div>

        <div className="field-group">
          <label className="field-label">
            <Ico name="mic" size={12} /> Chave Deepgram <span className="optional">opcional</span>
          </label>
          <input
            type="password"
            className="field-input"
            placeholder="Para Auto-Ouvir em tempo real"
            value={deepgramApiKey}
            onChange={(e) => setDeepgram(e.target.value)}
          />
          <div className="field-hint">deepgram.com · Escuta automática de reuniões</div>
        </div>

        <div className="field-group">
          <label className="field-label">
            <Ico name="volume" size={12} /> Chave ElevenLabs{' '}
            <span className="optional">opcional</span>
          </label>
          <input
            type="password"
            className="field-input"
            placeholder="Para resposta em voz no fone"
            value={elevenLabsApiKey}
            onChange={(e) => setEleven(e.target.value)}
          />
          <div className="field-hint">elevenlabs.io · IA fala a resposta no seu fone</div>
        </div>

        <button className="primary-btn" onClick={save} disabled={!claudeApiKey}>
          Começar <Ico name="send" size={13} color="white" />
        </button>
      </div>
    </div>
  )
}
