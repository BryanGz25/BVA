import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { formatMoment } from './live-ui'

export type ThreadMessage = {
  id: string
  body: string
  createdAt: string
  /** Quién lo escribió, ya listo para mostrar. */
  who: string
  /** end: el lado propio (BVA en su panel, la empresa en el suyo). */
  side: 'start' | 'end'
  /** Etiqueta extra, p. ej. «Nota interna». */
  tag?: string
}

/** Conversación de un ticket como burbujas (lo usan el panel de BVA y el de la empresa). */
@Component({
  selector: 'bva-ticket-thread',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ol class="m-0 grid list-none gap-3 p-0">
      @for (m of messages(); track m.id) {
        <li [class]="'flex ' + (m.side === 'end' ? 'justify-end' : 'justify-start')">
          <div [class]="'grid max-w-[min(42rem,100%)] gap-1 rounded-xl border px-4 py-3 text-sm ' +
            (m.tag ? 'border-dashed border-amber-500/60 bg-amber-500/10' : m.side === 'end' ? 'border-blue/30 bg-blue/8' : 'border-edge bg-subtle')">
            <span class="flex flex-wrap items-center gap-2 text-xs text-dim">
              <span class="font-semibold text-fg">{{ m.who }}</span>
              <span>{{ moment(m.createdAt) }}</span>
              @if (m.tag) {
                <span class="font-semibold text-amber-700 dark:text-amber-300">{{ m.tag }}</span>
              }
            </span>
            <p class="m-0 whitespace-pre-wrap wrap-break-word">{{ m.body }}</p>
          </div>
        </li>
      }
    </ol>
  `,
})
export class TicketThread {
  readonly messages = input.required<readonly ThreadMessage[]>()
  protected readonly moment = formatMoment
}
