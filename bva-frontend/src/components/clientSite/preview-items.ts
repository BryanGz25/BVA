import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { blankPreview, clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteLayout } from '../../utils/siteModel'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import { SITE_STYLES } from './siteStyles'

/** Productos o servicios del cliente con su precio; como tienda, cada uno se agrega al carrito. */
@Component({
  selector: 'bva-preview-items',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-6 bg-white " + style().section' },
  template: `
    <div class="flex flex-col gap-2">
      @if (shop()) {
        <span [class]="style().eyebrow">{{ shopText.title }}</span>
      }
      <p [class]="style().title">{{ draft().itemsTitle || '—' }}</p>
      @if (shop()) {
        <p class="text-[0.9rem] text-muted">{{ shopText.lead }}</p>
      }
    </div>
    <ul class="m-0 grid list-none grid-cols-1 gap-3 p-0 @lg:grid-cols-2 @3xl:grid-cols-3">
      @for (item of draft().items; track $index) {
        @let added = shop()?.cart()?.includes(item.name);
        <li [class]="'flex animate-[fade-in_300ms_ease-out_both] flex-col gap-3 p-4 ' + style().card">
          <span aria-hidden="true" class="block h-1.5 w-10 rounded-full bg-(--pv-accent)"></span>
          <span class="font-semibold wrap-break-word text-ink">{{ item.name || '…' }}</span>
          <div class="mt-auto flex items-center justify-between gap-3">
            <span class="text-[0.9rem] text-muted">{{ item.price }}</span>
            @if (shop(); as s) {
              <button
                type="button"
                (click)="s.addToCart(item.name)"
                [class]="'min-h-8 cursor-pointer px-3 text-[0.75rem] font-semibold ' + (added ? 'text-success' : style().button)"
              >{{ added ? shopText.added : shopText.add }}</button>
            } @else {
              <span [class]="'px-3 py-1 text-[0.75rem] font-semibold ' + style().ghost">{{ order }}</span>
            }
          </div>
        </li>
      }
    </ul>
    @if (shop(); as s) {
      @if (s.cart().length > 0) {
        <span [class]="'animate-[rise_320ms_var(--ease-brand)_both] self-end px-5 py-2.5 text-[0.85rem] font-semibold ' + style().button">
          {{ shopText.checkout }} · {{ shopText.cart(s.cart().length) }}
        </span>
      }
    }
  `,
})
export class PreviewItems {
  readonly draft = input.required<Draft>()
  readonly layout = input<SiteLayout>('clasico')
  /** Con el módulo de comercio la sección es una tienda con carrito. */
  readonly shop = input<SiteDemo>()
  protected readonly style = computed(() => SITE_STYLES[this.layout()])
  protected readonly shopText = clientSite.shop
  protected readonly order = blankPreview.site.order
}
