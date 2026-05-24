import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'
import { changeOpacity, toggleTts } from '../lib/actions'

export function CaptureBar({
  onToggleAutoListen,
  onToggleAutoScreen
}: {
  onToggleAutoListen: () => void
  onToggleAutoScreen: () => void
}) {
  const autoListen = useStore((s) => s.autoListen)
  const autoScreen = useStore((s) => s.autoScreen)
  const ttsEnabled = useStore((s) => s.ttsEnabled)
  const opacity = useStore((s) => s.opacity)
  const isTranscribing = useStore((s) => s.isTranscribing)

  return (
    <div className="capture-bar">
      <button
        className={`cap-btn ${autoListen ? 'cap-on' : ''}`}
        onClick={onToggleAutoListen}
        title="Ouvir reunião automaticamente"
      >
        <Ico name="mic" size={12} color={autoListen ? '#34d399' : 'currentColor'} />
        <span>Auto-Ouvir</span>
        {isTranscribing && (
          <div className="wave-mini">
            <span />
            <span />
            <span />
          </div>
        )}
      </button>
      <div className="cap-divider" />
      <button
        className={`cap-btn ${autoScreen ? 'cap-on' : ''}`}
        onClick={onToggleAutoScreen}
        title="Ler tela automaticamente"
      >
        <Ico name="screen" size={12} color={autoScreen ? '#38bdf8' : 'currentColor'} />
        <span>Ler Tela</span>
      </button>
      <div className="cap-divider" />
      <button
        className={`cap-btn ${ttsEnabled ? 'cap-on' : ''}`}
        onClick={toggleTts}
        title="Falar resposta no fone"
      >
        <Ico name="volume" size={12} color={ttsEnabled ? '#fbbf24' : 'currentColor'} />
        <span>Voz</span>
      </button>
      <div className="cap-divider" />
      <div className="opacity-mini" title={`Opacidade: ${Math.round(opacity * 100)}%`}>
        <Ico name="eye" size={11} />
        <input
          type="range"
          min="0.08"
          max="1"
          step="0.05"
          value={opacity}
          onChange={(e) => changeOpacity(parseFloat(e.target.value))}
          className="slider-mini"
        />
      </div>
    </div>
  )
}
