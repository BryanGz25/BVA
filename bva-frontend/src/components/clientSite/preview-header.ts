import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { PreviewLogo } from '../ui/preview-logo'
import { clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'

/** Encabezado del sitio del cliente: logo, nombre, menú con sus secciones y, si vende, el carrito. */
@Component({
  selector: 'bva-preview-header',
  imports: [PreviewLogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3.5 @2xl:px-8' },
  template: `
    <div class="flex min-w-0 items-center gap-3">
      <bva-preview-logo [name]="draft().name" [url]="logoUrl()" [shape]="draft().logoShape" [size]="36" />
      <span class="truncate font-(family-name:--pv-font) text-[1.05rem] font-bold text-ink">{{ draft().name || '—' }}</span>
    </div>
    <div class="flex items-center gap-5">
      <nav aria-hidden="true" class="hidden items-center gap-5 text-[0.82rem] font-medium text-muted @3xl:flex">
        @for (item of nav(); track item.id; let i = $index) {
          <span [class]="i === 0 ? 'text-ink' : ''">{{ item.label }}</span>
        }
      </nav>
      @if (cartCount() !== undefined) {
        @for (k of [cartCount()]; track k) {
          <span class="inline-flex animate-[fade-in_250ms_ease-out_both] items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-ink">
            <span aria-hidden="true">🛒</span>{{ shop.cart(k!) }}
          </span>
        }
      }
      <span aria-hidden="true" class="flex flex-col gap-1 @3xl:hidden">
        <span class="block h-0.5 w-5 rounded bg-ink"></span>
        <span class="block h-0.5 w-5 rounded bg-ink"></span>
        <span class="block h-0.5 w-5 rounded bg-ink"></span>
      </span>
    </div>
  `,
})
export class PreviewHeader {
  readonly draft = input.required<Draft>()
  readonly logoUrl = input<string | null>(null)
  /** Enlaces del menú: las secciones que tiene esta página. */
  readonly nav = input.required<readonly { id: string; label: string }[]>()
  /** Productos en el carrito (solo con el módulo de comercio). */
  readonly cartCount = input<number>()
  protected readonly shop = clientSite.shop
}
