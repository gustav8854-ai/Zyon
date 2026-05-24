import { useState } from 'react'
import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { StealthBanner } from '../components/StealthBanner'
import { CONTEXT_LABEL } from '../lib/prompts'
import { toggleGhost, toggleClickThrough, changeOpacity, changeContext } from '../lib/actions'
import type { ContextMode } from '../../../shared/ipc'

export function Settings() {
  const setView = useStore((s) => s.setView)
  const setFlags = useStore((s) => s.setFlags)
  const clearMessages = useStore((s) => s.clearMessages)
  const setActiveId = useStore((s) => s.setActiveConversationId)
  const flags = useStore((s) => s.flags)
  const ghostMode = useStore((s) => s.ghostMode)
  const clickThrough = useStore((s) => s.clickThrough)
  const opacity = useStore((s) => s.opacity)
  const contextMode = useStore((s) => s.contextMode)

  const [temp, setTemp] = useState<Record<string, string>>({})
  const [saveMsg, setSaveMsg] = useState('')

  const keyFields = [
    { label: 'Claude API', icon: 'brain', key: 'claudeApiKey', hint: 'console.anthropic.com', has: flags.hasClaudeKey },
    { label: 'Deepgram', icon: 'mic', key: 'deepgramApiKey', hint: 'deepgram.com · Auto-Ouvir', has: flags.hasDeepgramKey },
    { label: 'ElevenLabs', icon: 'volume', key: 'elevenLabsApiKey', hint: 'elevenlabs.io · Voz', has: flags.hasElevenLabsKey }
  ] as const

  const save = async () => {
    if (temp.claudeApiKey) await window.electron.setApiKey(temp.claudeApiKey)
    if (temp.deepgramApiKey) await window.electron.setDeepgramKey(temp.deepgramApiKey)
    if (temp.elevenLabsApiKey) await window.electron.setElevenLabsKey(temp.elevenLabsApiKey)
    if (temp.resumeText !== undefined) await window.electron.setResume(temp.resumeText)
    if (temp.jobDescriptionText !== undefined)
      await window.electron.setJobDescription(temp.jobDescriptionText)
    const s = await window.electron.getAllSettings()
    setFlags({
      hasClaudeKey: s.hasClaudeKey,
      hasDeepgramKey: s.hasDeepgramKey,
      hasElevenLabsKey: s.hasElevenLabsKey,
      hasResume: s.hasResume,
      hasJobDescription: s.hasJobDescription
    })
    setTemp({})
    setSaveMsg('Salvo!')
    setTimeout(() => {
      setSaveMsg('')
      setView('chat')
    }, 800)
  }

  return (
    <div className="screen">
      <div className="top-bar drag">
        <button className="ghost-btn nodrag" onClick={() => setView('chat')}>
          <Ico name="back" size={13} />
        </button>
        <span className="bar-title">Configurações</span>
        <div style={{ width: 28 }} />
      </div>

      <StealthBanner />

      <div className="settings-body">
        <div className="settings-section">
          <div className="section-title">Chaves de API</div>
          {keyFields.map((f) => (
            <div className="field-group" key={f.key}>
              <label className="field-label">
                <Ico name={f.icon} size={11} /> {f.label}
              </label>
              <input
                type="password"
                className="field-input"
                placeholder={
                  f.has ? '•••• configurada — deixe em branco p/ manter' : `Cole a chave ${f.label}`
                }
                onChange={(e) => setTemp((p) => ({ ...p, [f.key]: e.target.value }))}
              />
              <div className="field-hint">{f.hint}</div>
            </div>
          ))}
        </div>

        <div className="settings-section">
          <div className="section-title">Perfil (modo Entrevista)</div>
          <div className="field-group">
            <label className="field-label">
              <Ico name="brain" size={11} /> Currículo
            </label>
            <textarea
              className="field-input profile-area"
              placeholder={
                flags.hasResume
                  ? '•••• salvo — em branco mantém'
                  : 'Cole aqui seu currículo (texto). Fica criptografado pelo SO.'
              }
              rows={6}
              onChange={(e) => setTemp((p) => ({ ...p, resumeText: e.target.value }))}
            />
            <div className="field-hint">
              Usado só no modo Entrevista para personalizar as respostas com suas experiências reais.
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">
              <Ico name="zap" size={11} /> Descrição da vaga
            </label>
            <textarea
              className="field-input profile-area"
              placeholder={
                flags.hasJobDescription
                  ? '•••• salva — em branco mantém'
                  : 'Cole aqui a descrição da vaga (texto).'
              }
              rows={6}
              onChange={(e) => setTemp((p) => ({ ...p, jobDescriptionText: e.target.value }))}
            />
            <div className="field-hint">
              As respostas serão alinhadas a esta vaga (palavras-chave, requisitos).
            </div>
          </div>
        </div>

        <div className="settings-section">
          <div className="section-title">Stealth</div>
          <div className="toggle-row">
            <div>
              <div className="toggle-label">Modo Fantasma</div>
              <div className="toggle-sub">Invisível ao compartilhar a tela (screen share)</div>
            </div>
            <button className={`toggle-btn ${ghostMode ? 'on' : ''}`} onClick={toggleGhost}>
              <div className="toggle-thumb" />
            </button>
          </div>
          <div className="toggle-row">
            <div>
              <div className="toggle-label">Click-through</div>
              <div className="toggle-sub">
                Cliques atravessam o painel. Para desativar use Ctrl+Shift+X (o painel deixa de
                responder ao mouse).
              </div>
            </div>
            <button
              className={`toggle-btn ${clickThrough ? 'on' : ''}`}
              onClick={toggleClickThrough}
            >
              <div className="toggle-thumb" />
            </button>
          </div>
          <div className="field-group">
            <label className="field-label">Opacidade da janela</label>
            <div className="slider-row">
              <input
                type="range"
                min="0.08"
                max="1"
                step="0.01"
                value={opacity}
                className="slider"
                onChange={(e) => changeOpacity(parseFloat(e.target.value))}
              />
              <span className="slider-val">{Math.round(opacity * 100)}%</span>
            </div>
            <div className="field-hint">Ctrl+Shift+- e Ctrl+Shift+= ajustam rapidamente</div>
          </div>
        </div>

        <div className="settings-section">
          <div className="section-title">Modo de Contexto</div>
          <div className="context-grid">
            {(Object.keys(CONTEXT_LABEL) as ContextMode[]).map((mode) => (
              <button
                key={mode}
                className={`ctx-btn ${contextMode === mode ? 'active' : ''}`}
                onClick={() => changeContext(mode)}
              >
                {CONTEXT_LABEL[mode]}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <div className="section-title">Atalhos de Teclado</div>
          <div className="shortcut-list">
            <div className="shortcut-item">
              <span>Mostrar / Ocultar</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>Z</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Modo Fantasma</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>G</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Click-through</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>X</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Esconder agora (pânico)</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>H</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Menos opaco</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>−</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Mais opaco</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd>
                <kbd>Shift</kbd>
                <kbd>=</kbd>
              </div>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <div className="section-title">Conversa</div>
          <button
            className="danger-btn"
            onClick={() => {
              // Preserva a conversa anterior em disco; começa uma nova.
              clearMessages()
              setActiveId(null)
              setView('chat')
            }}
          >
            <Ico name="trash" size={13} /> Limpar histórico
          </button>
        </div>

        <button className={`primary-btn ${saveMsg ? 'success' : ''}`} onClick={save}>
          {saveMsg ? (
            <>
              <Ico name="check" size={13} color="white" /> {saveMsg}
            </>
          ) : (
            'Salvar configurações'
          )}
        </button>
      </div>
    </div>
  )
}
