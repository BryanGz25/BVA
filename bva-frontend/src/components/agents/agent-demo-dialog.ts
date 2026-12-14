import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { AgentDemo } from './agent-demo'
import { agentDemo, agents } from '../../content/es'
import { useModalDialog } from '../../hooks/useModalDialog'

type ItemId = keyof typeof agents.items

/** «Ver cómo funciona» de una tarjeta: la vista previa de ese agente en una ventana, con el ejemplo a elegir. */
@Component({
  selector: 'bva-agent-demo-dialog',
  imports: [AgentDemo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <dialog
      #dialog
      (close)="closed.emit()"
      [attr.aria-label]="item() ? text.dialogOf(item()!.name) : text.eyebrow"
      class="m-auto max-h-[94svh] w-[min(96vw,1320px)] max-w-none overflow-y-auto overscroll-contain rounded-lg border-0 bg-mist p-0 text-ink shadow-2xl backdrop:bg-[rgba(10,10,11,0.72)] backdrop:backdrop-blur-sm"
    >
      @if (agent(); as id) {
        <div class="flex flex-col gap-5 p-6 max-[520px]:p-3">
          <header class="flex items-start justify-between gap-4">
            <div class="flex min-w-0 items-start gap-3">
              <span aria-hidden="true" class="grid size-11 shrink-0 place-items-center rounded-md bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)] text-[0.9rem] font-bold text-white">IA</span>
              <div class="flex min-w-0 flex-col gap-1">
                <span class="text-[0.75rem] font-bold tracking-[0.14em] text-blue-strong uppercase">{{ text.eyebrow }}</span>
                <p class="font-display text-[1.35rem] leading-tight font-bold">{{ item()?.name }}</p>
                <p class="max-w-[70ch] text-[0.9rem] leading-snug text-muted">{{ item()?.text }}</p>
              </div>
            </div>
            <button type="button" (click)="closed.emit()" class="min-h-10 shrink-0 cursor-pointer rounded-md border border-line bg-white px-4 text-[0.85rem] font-semibold hover:border-ink">{{ text.close }}</button>
          </header>
          <bva-agent-demo [agent]="id" [pickAgent]="false" siteHeight="h-[min(62svh,620px)]" />
        </div>
      }
    </dialog>
  `,
})
export class AgentDemoDialog {
  /** Agente que se muestra; null la cierra. */
  readonly agent = input<string | null>(null)
  readonly closed = output<void>()
  protected readonly text = agentDemo
  protected readonly item = computed(() => {
    const id = this.agent()
    return id ? agents.items[id as ItemId] : null
  })
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog')
  constructor() {
    useModalDialog(
      () => this.dialog()?.nativeElement,
      () => this.agent() !== null,
    )
  }
}
