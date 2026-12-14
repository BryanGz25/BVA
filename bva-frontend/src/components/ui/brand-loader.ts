import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { layout } from '../../content/es'

const SIZES = { sm: 20, md: 40, lg: 64 } as const
const PIECE = 'animate-loader-piece origin-center [transform-box:fill-box] motion-reduce:animate-none motion-reduce:opacity-100'

/**
 * Carga con la marca: el isotipo de BVA se arma pieza por pieza (base y dos «play») dentro de un
 * anillo que gira. Reemplaza los círculos genéricos. `tone="light"` sobre fondos oscuros. Con
 * `label` muestra el texto al lado; siempre anuncia «Cargando» a los lectores de pantalla.
 */
@Component({
  selector: 'bva-brand-loader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', class: 'inline-flex items-center gap-3' },
  template: `
    <svg [attr.width]="px()" [attr.height]="px()" viewBox="0 0 64 64" aria-hidden="true" class="shrink-0">
      <circle cx="32" cy="32" r="29" fill="none" [attr.stroke]="track()" stroke-width="3" />
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="none"
        stroke="#2F5BFF"
        stroke-width="3"
        stroke-linecap="round"
        stroke-dasharray="46 136"
        class="origin-center animate-loader-orbit motion-reduce:animate-none"
      />
      <g transform="translate(12.8 12.8) scale(0.6)">
        <rect x="12" y="10" width="9" height="44" rx="3" [attr.fill]="base()" [class]="piece" style="animation-delay: 0s" />
        <path d="M21 10 L44 21 L21 32 Z" [attr.fill]="base()" [attr.stroke]="base()" stroke-width="3" stroke-linejoin="round" [class]="piece" style="animation-delay: 0.16s" />
        <path d="M21 32 L49 43 L21 54 Z" fill="#2F5BFF" stroke="#2F5BFF" stroke-width="3" stroke-linejoin="round" [class]="piece" style="animation-delay: 0.32s" />
      </g>
    </svg>
    @if (label()) {
      <span class="text-sm font-semibold" [class]="tone() === 'light' ? 'text-white/80' : 'text-dim'">{{ label() }}</span>
    } @else {
      <span class="sr-only">{{ loading }}</span>
    }
  `,
})
export class BrandLoader {
  readonly size = input<keyof typeof SIZES>('md')
  readonly tone = input<'dark' | 'light'>('dark')
  readonly label = input<string>()
  protected readonly loading = layout.loading
  protected readonly piece = PIECE
  protected readonly px = computed(() => SIZES[this.size()])
  protected readonly base = computed(() => (this.tone() === 'light' ? '#FFFFFF' : '#0A0A0B'))
  protected readonly track = computed(() => (this.tone() === 'light' ? 'rgb(255 255 255 / 0.12)' : 'rgb(10 10 11 / 0.08)'))
}
