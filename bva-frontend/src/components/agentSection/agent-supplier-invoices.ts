import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE, BTN_MAIN } from '../admin/live-ui'
import { useSupplierInvoices } from '../../hooks/useSupplierInvoices'
import { money } from '../../utils/crm'
import { agentSections } from '../../content/es'

const TONE: Record<string, string> = {
  pending: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  approved: 'bg-[rgba(15,118,110,0.12)] text-success',
  rejected: 'bg-subtle text-dim',
}

/** Facturas de proveedores registradas por el agente: la dueña o el administrador las aprueban o rechazan. */
@Component({
  selector: 'bva-agent-supplier-invoices',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2' },
  template: `
    <h3 class="text-sm font-semibold">{{ text.title }}</h3>
    @if (canReview()) {
      <div class="grid gap-2 rounded-md border border-dashed border-edge p-4 text-sm">
        <p class="m-0 font-semibold">{{ text.xmlTitle }}</p>
        <p class="m-0 text-dim">{{ text.xmlLead }}</p>
        <label [class]="main + ' cursor-pointer justify-self-start'" [class.opacity-60]="inv.busy() === 'xml'">
          {{ inv.busy() === 'xml' ? text.xmlBusy : text.xmlPick }}
          <input type="file" accept=".xml,application/xml,text/xml" multiple class="sr-only" [disabled]="inv.busy() !== null" (change)="pick($event)" />
        </label>
        @if (inv.uploaded() > 0) {
          <p class="m-0 text-success">{{ text.xmlDone(inv.uploaded()) }}</p>
        }
      </div>
    }
    @if (!inv.loading() && inv.invoices().length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    }
    @if (inv.error()) {
      <p role="alert" class="m-0 text-sm text-error">{{ inv.error() }}</p>
    }
    <ul class="m-0 grid list-none gap-2 p-0">
      @for (i of inv.invoices(); track i.id) {
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
          <span class="min-w-0 wrap-break-word">
            <span class="font-semibold">{{ i.supplier }}</span>
            <span class="block text-xs text-dim">{{ i.number ?? '—' }} · {{ i.issuedOn ?? '—' }} · {{ i.currency === 'CRC' ? money(i.total) : i.currency + ' ' + i.total }}</span>
          </span>
          <span class="flex flex-wrap items-center gap-2">
            <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + tone[i.status]">{{ text.statuses[i.status] }}</span>
            @if (canReview() && i.status === 'pending') {
              <button type="button" [class]="main" [disabled]="inv.busy() !== null" (click)="inv.review(i.id, 'approved')">{{ text.approve }}</button>
              <button type="button" [class]="line" [disabled]="inv.busy() !== null" (click)="inv.review(i.id, 'rejected')">{{ text.reject }}</button>
            }
          </span>
        </li>
      }
    </ul>
  `,
})
export class AgentSupplierInvoices {
  /** Cambia al registrar una factura: la lista se vuelve a pedir. */
  readonly version = input(0)
  readonly canReview = input(false)
  protected readonly text = agentSections.invoices
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly money = money
  protected readonly tone = TONE
  protected readonly inv = useSupplierInvoices(() => this.version())
  protected readonly pick = (event: Event) => {
    const field = event.target as HTMLInputElement
    void this.inv.upload(field.files).finally(() => (field.value = ''))
  }
}
