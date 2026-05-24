import { useStore } from '../store/useStore'
import { Ico } from '../lib/icons'

// Quando o click-through está ativo, o painel ignora o mouse — o usuário
// PRECISA do atalho/tray para voltar a interagir. Este aviso é essencial.
export function StealthBanner() {
  const clickThrough = useStore((s) => s.clickThrough)
  if (!clickThrough) return null
  return (
    <div className="stealth-banner">
      <Ico name="ghost" size={11} color="#5b8cff" />
      <span>
        Click-through ativo — cliques atravessam o painel. <strong>Ctrl+Shift+X</strong> para
        interagir; <strong>Ctrl+Shift+H</strong> esconde.
      </span>
    </div>
  )
}
