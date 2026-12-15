import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { admin } from '../../content/es'

const BUTTON =
  'min-h-8 min-w-8 cursor-pointer rounded-md px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40'

/** Páginas numeradas; con muchas páginas muestra la primera, la última y las vecinas. */
export function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const near = [page - 1, page, page + 1].filter((p) => p > 1 && p < pages)
  const list: (number | '…')[] = [1]
  if (near[0] > 2) list.push('…')
  list.push(...near)
  if (near[near.length - 1] < pages - 1) list.push('…')
  list.push(pages)
  return list
}

/** Pie de tabla: rango mostrado y controles para cambiar de página. */
@Component({
  selector: 'bva-admin-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <nav [attr.aria-label]="text.label" class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-4">
      <p class="text-xs text-dim">{{ text.range(from(), to(), total()) }}</p>
      <div class="flex flex-wrap items-center gap-1">
        <button type="button" (click)="changed.emit(page() - 1)" [disabled]="page() === 1" [class]="button + ' text-dim hover:bg-subtle hover:text-fg'">‹ {{ text.previous }}</button>
        @for (p of list(); track $index) {
          @if (p === '…') {
            <span class="px-1 text-xs text-dim">…</span>
          } @else {
            <button
              type="button"
              (click)="changed.emit(p)"
              [attr.aria-label]="text.page(p)"
              [attr.aria-current]="p === page() ? 'page' : null"
              [class]="button + ' ' + (p === page() ? 'bg-accent text-accent-contrast' : 'text-dim hover:bg-subtle hover:text-fg')"
            >{{ p }}</button>
          }
        }
        <button type="button" (click)="changed.emit(page() + 1)" [disabled]="page() === pages()" [class]="button + ' text-dim hover:bg-subtle hover:text-fg'">{{ text.next }} ›</button>
      </div>
    </nav>
  `,
})
export class AdminPagination {
  readonly page = input.required<number>()
  readonly pages = input.required<number>()
  readonly from = input.required<number>()
  readonly to = input.required<number>()
  readonly total = input.required<number>()
  readonly changed = output<number>()
  protected readonly text = admin.pagination
  protected readonly button = BUTTON
  protected readonly list = computed(() => pageList(this.page(), this.pages()))
}
