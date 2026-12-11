import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Garland } from './garland'
import { DecorParticle } from './decor-particle'
import { SantaFlight } from './santa-flight'
import { PARTICLES, SEASON_STYLES } from '../../config/seasonalDecor'
import type { Season } from '../../utils/seasons'

/** Lo que gira mientras cae: el confeti, los pétalos y las hojas dan vueltas; la nieve no. */
const SPINS = new Set(['confetti', 'petal', 'leaf'])

/**
 * Decoración de temporada: una guirnalda a todo el ancho y figuras que caen despacio, unas cerca
 * y otras lejos (más pequeñas y desenfocadas). Todo va traslúcido para no tapar textos ni botones
 * y no se puede tocar; los lectores de pantalla la ignoran, en celular caen menos figuras y con
 * «reducir movimiento» no se mueve nada. En Navidad, además, pasa Santa en su trineo soltando regalos.
 *
 * placement: «below-header» cuelga fija bajo el encabezado (web de BVA); «strip» va arriba de la
 * página de una empresa, en su propio espacio.
 */
@Component({
  selector: 'bva-seasonal-decor',
  imports: [Garland, DecorParticle, SantaFlight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (decor(); as d) {
      <div aria-hidden="true" [attr.data-season]="season()" class="pointer-events-none select-none print:hidden">
        <div [class]="placement() === 'below-header' ? 'fixed inset-x-0 top-header z-40 opacity-70' : 'relative z-10 opacity-70'">
          <bva-garland [decor]="d" />
        </div>
        <div class="fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
          @if (season() === 'navidad') {
            <bva-santa-flight />
          }
          @for (p of particles; track p.left; let i = $index) {
            <span
              [class]="'absolute -top-8 animate-decor-fall opacity-0 ' + (i % 2 ? 'max-sm:hidden' : '')"
              [style.left.%]="p.left"
              [style.font-size.px]="p.size"
              [style.animation-delay.s]="p.delay"
              [style.animation-duration.s]="p.duration"
            >
              <span
                [class]="'block ' + (p.far ? 'opacity-25 blur-[1.2px]' : 'opacity-45') + (spin() ? ' animate-decor-flip' : '')"
                [style.animation-delay]="spin() ? '-' + (i * 0.6).toFixed(1) + 's' : null"
              >
                <bva-decor-particle [shape]="d.particle" [color]="d.particleColors[i % d.particleColors.length]!" />
              </span>
            </span>
          }
        </div>
      </div>
    }
  `,
})
export class SeasonalDecor {
  readonly season = input<Season | null>(null)
  readonly placement = input<'below-header' | 'strip'>('strip')
  protected readonly particles = PARTICLES
  protected readonly decor = computed(() => {
    const season = this.season()
    return season ? SEASON_STYLES[season] : null
  })
  protected readonly spin = computed(() => SPINS.has(this.decor()?.particle ?? ''))
}
