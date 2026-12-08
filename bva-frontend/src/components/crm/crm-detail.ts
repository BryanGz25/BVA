import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { useCrmLoad } from '../../hooks/useCrmLoad'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { crm } from '../../content/es'
import type { DetailSection } from '../../utils/crm'
import { SMALL_BUTTON } from './crmClasses'

/** Ficha de un registro: historial del cliente, líneas del pedido o kardex del producto. */
@Component({
  selector: 'bva-crm-detail',
  imports: [PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3 rounded-md border border-fg bg-subtle p-4' },
  template: `
    <div class="flex flex-wrap items-start justify-between gap-2">
      <h3 #heading tabindex="-1" class="min-w-0 scroll-mt-28 font-display text-lg font-semibold wrap-break-word">{{ title() }}</h3>
      <button type="button" (click)="closed.emit()" [class]="small">{{ text.close }}</button>
    </div>
    <bva-panel-state [loading]="load.loading()" [error]="load.error()" [empty]="!load.loading() && !load.error() && allEmpty()" [emptyText]="text.detail.noHistory" (retry)="load.reload()" />
    @for (section of visible(); track section.title) {
      <div class="rounded-md bg-surface p-3">
        <h4 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ section.title }}</h4>
        <ul class="m-0 mt-2 grid list-none gap-1 p-0 text-sm">
          @for (line of section.lines; track $index) {
            <li class="wrap-break-word">{{ line }}</li>
          }
        </ul>
      </div>
    }
  `,
})
export class CrmDetail {
  readonly title = input.required<string>()
  readonly path = input.required<string>()
  readonly sections = input.required<(data: unknown) => DetailSection[]>()
  readonly closed = output<void>()
  private readonly heading = viewChild<ElementRef<HTMLHeadingElement>>('heading')
  protected readonly text = crm
  protected readonly small = SMALL_BUTTON
  protected readonly load = useCrmLoad<unknown>(() => this.path())
  protected readonly list = computed(() => {
    const data = this.load.data()
    return data && !this.load.loading() && !this.load.error() ? this.sections()(data) : []
  })
  protected readonly visible = computed(() => this.list().filter((s) => s.lines.length))
  protected readonly allEmpty = computed(() => this.list().every((s) => !s.lines.length))
  constructor() {
    useFocusOnMount(() => this.heading()?.nativeElement)
  }
}
