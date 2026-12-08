import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { crm } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

/** Anterior y siguiente; no aparece si todo cabe en una página. */
@Component({
  selector: 'bva-crm-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (pages() > 1) {
      <nav [attr.aria-label]="text.page(page(), pages())" class="flex flex-wrap items-center justify-between gap-3 text-sm">
        <button type="button" [disabled]="page() <= 1" (click)="changed.emit(page() - 1)" [class]="small">← {{ text.prev }}</button>
        <span class="text-dim">{{ text.page(page(), pages()) }}</span>
        <button type="button" [disabled]="page() >= pages()" (click)="changed.emit(page() + 1)" [class]="small">{{ text.next }} →</button>
      </nav>
    }
  `,
})
export class CrmPager {
  readonly page = input.required<number>()
  readonly pages = input.required<number>()
  readonly changed = output<number>()
  protected readonly text = crm
  protected readonly small = SMALL_BUTTON
}
