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

/**
 * Decoración de temporada: una guirnalda a todo el ancho y algunas figuras que caen despacio.
 * Es solo adorno: no se puede tocar (no tapa botones), los lectores de pantalla la ignoran, en
 * celular caen menos figuras y con «reducir movimiento» no se mueve nada.
 */
export default function SeasonalDecor({ season, placement }: Props) {
  if (!season) return null
  const style = SEASON_STYLES[season]
  return (
    <div aria-hidden="true" data-season={season} className="pointer-events-none select-none print:hidden">
      <div className={placement === 'below-header' ? 'fixed inset-x-0 top-header z-40' : 'relative z-10 h-11'}>
        <Garland style={style} />
      </div>
      <div className="fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
        {PARTICLES.map((p, i) => (
          <span
            key={p.left}
            className={`absolute -top-8 animate-decor-fall leading-none opacity-0 ${i % 2 ? 'max-sm:hidden' : ''}`}
            style={{
              left: `${p.left}%`,
              fontSize: p.size,
              color: style.particleColors[i % style.particleColors.length],
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          >
            {style.particle}
          </span>
        ))}
      </div>
    </div>
  )
}
