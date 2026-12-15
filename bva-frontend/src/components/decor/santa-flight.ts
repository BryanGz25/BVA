import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SantaSleigh } from './santa-sleigh'
import { SANTA, SANTA_GIFTS } from '../../config/santaFlight'

/**
 * Navidad: cada 45 s Santa cruza la parte alta de la pantalla con sus doce renos, el letrero de la
 * promoción navideña en la cola, y va soltando regalos que caen girando. Es solo CSS (config/santaFlight.ts explica cómo se sincroniza); va dentro de la
 * capa de partículas, así que no se puede tocar, los lectores de pantalla lo ignoran y con
 * «reducir movimiento» no aparece.
 */
@Component({
  selector: 'bva-santa-flight',
  imports: [SantaSleigh],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div
      class="absolute top-[calc(var(--spacing-header)+0.25rem)] left-0 w-[320px] animate-santa-fly opacity-0 sm:w-[380px]"
      [style.animation-delay.s]="santa.START"
      [style.animation-duration.s]="santa.CYCLE"
    >
      <div class="animate-santa-bob motion-reduce:animate-none">
        <bva-santa-sleigh />
      </div>
    </div>
    @for (g of gifts; track g.left) {
      <span
        [class]="'absolute top-[calc(var(--spacing-header)+2rem)] animate-gift-drop opacity-0 sm:top-[calc(var(--spacing-header)+2.5rem)] ' + (g.mobile ? '' : 'max-sm:hidden')"
        [style.left.%]="g.left"
        [style.animation-delay.s]="g.delay"
        [style.animation-duration.s]="santa.CYCLE"
      >
        <svg viewBox="0 0 24 24" [attr.width]="g.size" [attr.height]="g.size" class="block overflow-visible drop-shadow-[0_3px_3px_rgb(0_0_0/0.3)]">
          <rect x="3" y="9" width="18" height="13" rx="1.5" [attr.fill]="g.box" />
          <rect x="2" y="6" width="20" height="4.5" rx="1.2" [attr.fill]="g.box" />
          <rect x="2" y="6" width="20" height="4.5" rx="1.2" fill="#FFFFFF" opacity="0.18" />
          <path d="M12 6V22" [attr.stroke]="g.ribbon" stroke-width="3" />
          <path d="M12 6C9 1 4 2 6 5.6C7 6.6 10 6.4 12 6ZM12 6C15 1 20 2 18 5.6C17 6.6 14 6.4 12 6Z" [attr.fill]="g.ribbon" />
        </svg>
      </span>
    }
  `,
})
export class SantaFlight {
  protected readonly santa = SANTA
  protected readonly gifts = SANTA_GIFTS
}
