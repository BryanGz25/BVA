import DecorParticle from './DecorParticle'
import Garland from './Garland'
import { PARTICLES, SEASON_STYLES } from '../../config/seasonalDecor'
import type { Season } from '../../utils/seasons'

type Props = {
  season: Season | null
  /**
   * below-header: la guirnalda cuelga fija bajo el encabezado del sitio (web de BVA).
   * strip: la guirnalda va arriba de la página, en su propio espacio (páginas de las empresas).
   */
  placement: 'below-header' | 'strip'
}

/** Lo que gira mientras cae: el confeti, los pétalos y las hojas dan vueltas; la nieve no. */
const SPINS = new Set(['confetti', 'petal', 'leaf'])

/**
 * Decoración de temporada: una guirnalda a todo el ancho y figuras que caen despacio, unas
 * cerca y otras lejos (más pequeñas y desenfocadas). Todo va traslúcido para no tapar textos ni
 * botones y no se puede tocar; los lectores de pantalla la ignoran, en celular caen menos
 * figuras y con «reducir movimiento» no se mueve nada.
 */
export default function SeasonalDecor({ season, placement }: Props) {
  if (!season) return null
  const style = SEASON_STYLES[season]
  const spin = SPINS.has(style.particle)
  return (
    <div aria-hidden="true" data-season={season} className="pointer-events-none select-none print:hidden">
      <div className={`opacity-70 ${placement === 'below-header' ? 'fixed inset-x-0 top-header z-40' : 'relative z-10'}`}>
        <Garland style={style} />
      </div>
      <div className="fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
        {PARTICLES.map((p, i) => (
          <span
            key={p.left}
            className={`absolute -top-8 animate-decor-fall opacity-0 ${i % 2 ? 'max-sm:hidden' : ''}`}
            style={{ left: `${p.left}%`, fontSize: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
          >
            <span
              className={`block ${p.far ? 'opacity-25 blur-[1.2px]' : 'opacity-45'} ${spin ? 'animate-decor-flip' : ''}`}
              style={spin ? { animationDelay: `-${(i * 0.6).toFixed(1)}s` } : undefined}
            >
              <DecorParticle shape={style.particle} color={style.particleColors[i % style.particleColors.length]!} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
