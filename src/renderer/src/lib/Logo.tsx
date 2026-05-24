import { useId } from 'react'

/**
 * Marca premium do Zyon Copilot — placa branca + símbolo azul.
 * Não é a letra "Z" tipográfica: é um logomark geométrico (linhagem Z,
 * tratado como ribbon de movimento). IDs únicos via useId p/ permitir
 * múltiplas instâncias na mesma tela sem colisão de <defs>.
 */
export function Logo({ size = 24 }: { size?: number }) {
  const uid = useId().replace(/:/g, '')
  const tile = `tile-${uid}`
  const mark = `mark-${uid}`
  const shadow = `sh-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Zyon Copilot"
    >
      <defs>
        <linearGradient id={tile} x1="32" y1="4" x2="32" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E9EEFA" />
        </linearGradient>
        <linearGradient id={mark} x1="17" y1="17" x2="47" y2="47" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <filter id={shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#1D4ED8" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Placa branca premium com aro sutil e leve elevação */}
      <g filter={`url(#${shadow})`}>
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${tile})`} />
        <rect
          x="4.6"
          y="4.6"
          width="54.8"
          height="54.8"
          rx="15.4"
          fill="none"
          stroke="#1D4ED8"
          strokeOpacity="0.12"
          strokeWidth="1.2"
        />
      </g>

      {/* Símbolo: ribbon geométrico em azul premium */}
      <path d="M17 17 H47 V24 L31 40 H47 V47 H17 V40 L33 24 H17 Z" fill={`url(#${mark})`} />
    </svg>
  )
}
