import type { SeasonStyle } from '../../config/seasonalDecor'

/** Banderín: tela en punta con la punta redondeada (centro arriba en 0,0). */
export const FLAG_PATH = 'M-18 0 L18 0 L1.4 41 Q0 44 -1.4 41 Z'

/** Ids de los degradados de una guirnalda: cada adorno los pide por el índice de su tono. */
export const decorIds = (gid: string) => ({
  glass: (k: number) => `url(#${gid}-glass-${k})`,
  halo: (k: number) => `url(#${gid}-halo-${k})`,
  cap: `url(#${gid}-cap)`,
  shade: `url(#${gid}-shade)`,
  flag: `url(#${gid}-flag)`,
  ember: `url(#${gid}-ember)`,
})

/**
 * Degradados compartidos: vidrio (brillo arriba a la izquierda), halo de luz,
 * casquillo de las luces, el brillo de las calabazas y la sombra de la tela de los banderines.
 */
export default function DecorDefs({ gid, style }: { gid: string; style: SeasonStyle }) {
  return (
    <defs>
      {style.tones.map((t, k) => (
        <g key={k}>
          <radialGradient id={`${gid}-glass-${k}`} cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stopColor={t.light} />
            <stop offset="0.45" stopColor={t.main} />
            <stop offset="1" stopColor={t.dark} />
          </radialGradient>
          <radialGradient id={`${gid}-halo-${k}`}>
            <stop offset="0" stopColor={t.main} stopOpacity="0.75" />
            <stop offset="0.45" stopColor={t.main} stopOpacity="0.28" />
            <stop offset="1" stopColor={t.main} stopOpacity="0" />
          </radialGradient>
        </g>
      ))}
      <linearGradient id={`${gid}-cap`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0E2318" />
        <stop offset="0.4" stopColor="#3C6B50" />
        <stop offset="1" stopColor="#0B1A12" />
      </linearGradient>
      <linearGradient id={`${gid}-shade`} x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
        <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
      </linearGradient>
      <radialGradient id={`${gid}-ember`}>
        <stop offset="0" stopColor="#FDE047" stopOpacity="0.55" />
        <stop offset="0.5" stopColor="#FB923C" stopOpacity="0.18" />
        <stop offset="1" stopColor="#FB923C" stopOpacity="0" />
      </radialGradient>
      <clipPath id={`${gid}-flag`}>
        <path d={FLAG_PATH} />
      </clipPath>
    </defs>
  )
}
