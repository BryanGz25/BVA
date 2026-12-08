import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, viewChild } from '@angular/core'
import { crm } from '../../content/es'
import type { CrmAction, CrmResource, CrmRow } from '../../utils/crm'
import type { CrmResourceState } from '../../hooks/useCrmResource'
import { CrmDetail } from './crm-detail'
import { CrmForm } from './crm-form'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

type OpenAction = { action: CrmAction; row: CrmRow; title: string; key: string }

/** Lo que está abierto sobre la lista: alta, edición, ficha o confirmación. */
@Component({
  selector: 'bva-crm-open-panel',
  imports: [CrmDetail, CrmForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (state().open(); as open) {
      @if (open.type === 'create') {
        @if (resource().create; as create) {
          <bva-crm-form [title]="addTitle()" method="POST" [path]="resource().path" [fields]="create.fields" (done)="state().done()" (cancelled)="state().close()" />
        }
      } @else if (detail(); as d) {
        @for (k of [d.key]; track k) {
          @switch (d.action.kind) {
            @case ('detail') {
              <bva-crm-detail [title]="d.title" [path]="detailPath()" [sections]="detailSections()" (closed)="state().close()" />
            }
            @case ('form') {
              <bva-crm-form
                [title]="d.title"
                [method]="formMethod()"
                [path]="formPath()"
                [fields]="formFields()"
                [row]="formRow()"
                [extra]="formExtra()"
                [full]="formFull()"
                (done)="state().done()"
                (cancelled)="state().close()"
              />
            }
            @default {
              <div role="alertdialog" [attr.aria-label]="d.title" class="grid gap-3 rounded-md border border-error bg-surface p-4">
                <p class="font-semibold wrap-break-word">{{ d.title }}</p>
                <p class="text-sm">{{ confirmText() }}</p>
                <div class="flex flex-wrap gap-2">
                  <button type="button" (click)="state().send(d.action, d.row)" [class]="primary">{{ text.confirm }}</button>
                  <button #cancel type="button" (click)="state().close()" [class]="small">{{ text.cancel }}</button>
                </div>
              </div>
            }
          }
        }
      }
    }
  `,
})
export class CrmOpenPanel {
  readonly resource = input.required<CrmResource>()
  readonly state = input.required<CrmResourceState>()
  private readonly cancel = viewChild<ElementRef<HTMLButtonElement>>('cancel')
  protected readonly text = crm
  protected readonly primary = PRIMARY_BUTTON
  protected readonly small = SMALL_BUTTON
  protected readonly addTitle = computed(() => crm.resources[this.resource().key].add)
  protected readonly detail = computed<OpenAction | null>(() => {
    const open = this.state().open()
    if (!open || open.type !== 'action') return null
    const { action, row } = open
    return { action, row, title: `${action.label}: ${this.resource().title(row)}`, key: `${action.id}-${row.id}` }
  })
  protected readonly detailPath = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'detail' ? d.action.path(d.row) : ''
  })
  protected readonly detailSections = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'detail' ? d.action.sections : () => []
  })
  protected readonly formMethod = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'form' ? d.action.method : 'POST'
  })
  protected readonly formPath = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'form' ? d.action.path(d.row) : ''
  })
  protected readonly formFields = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'form' ? d.action.fields : []
  })
  protected readonly formRow = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'form' && d.action.prefill ? d.row : undefined
  })
  protected readonly formExtra = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'form' ? d.action.body : undefined
  })
  protected readonly formFull = computed(() => {
    const d = this.detail()
    return Boolean(d && d.action.kind === 'form' && d.action.full)
  })
  protected readonly confirmText = computed(() => {
    const d = this.detail()
    return d && d.action.kind === 'send' ? d.action.confirm : ''
  })
  constructor() {
    // La confirmación lleva el foco al botón «Cancelar» (la opción segura).
    effect(() => this.cancel()?.nativeElement.focus())
  }
}
