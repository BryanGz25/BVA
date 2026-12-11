import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, viewChild } from '@angular/core'
import { WhatsappBubble } from './whatsapp-bubble'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/live-ui'
import type { WhatsappChatsState } from '../../hooks/useWhatsappChats'
import { chatLabel, phoneOfChat } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const text = panel.whatsapp.chats

/** Conversación abierta: encabezado con las acciones, mensajes y la caja para responder. */
@Component({
  selector: 'bva-whatsapp-thread',
  imports: [WhatsappBubble, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <header class="flex flex-wrap items-center gap-2 border-b border-edge px-3 py-2">
      <button type="button" class="cursor-pointer text-sm font-semibold text-dim hover:text-fg md:hidden" (click)="c().open(null)">{{ text.back }}</button>
      <div class="mr-auto grid">
        <strong class="text-sm text-fg">{{ name() }}</strong>
        @if (phone() && phone() !== name()) {
          <span class="text-xs text-dim">{{ phone() }}</span>
        }
      </div>
      @if ((c().chat()?.toAttend ?? 0) > 0) {
        <button type="button" [class]="line" [disabled]="busy()" (click)="c().markHandled()">{{ text.markHandled }}</button>
      }
      <button type="button" [class]="line" [disabled]="busy()" (click)="c().setPaused(!paused())">{{ paused() ? text.resume : text.pause }}</button>
    </header>
    @if (paused()) {
      <p class="m-0 bg-surface px-3 py-1 text-xs text-dim">{{ text.pausedHelp }}</p>
    }
    <div class="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite" [attr.aria-label]="text.thread(name())">
      @if (c().page()?.more) {
        <button type="button" [class]="line + ' mx-auto mb-3 block'" [disabled]="busy()" (click)="c().loadOlder()">{{ text.older }}</button>
      }
      <ul class="m-0 grid list-none gap-2 p-0">
        @for (m of c().page()?.messages ?? []; track m.id) {
          <li class="contents"><bva-whatsapp-bubble [m]="m" (use)="c().useSuggestion($event)" /></li>
        }
      </ul>
      <div #end></div>
    </div>
    <form class="grid gap-2 border-t border-edge p-3" (submit)="$event.preventDefault(); c().send()">
      <div class="flex gap-2">
        <textarea
          [attr.aria-label]="text.placeholder"
          [attr.placeholder]="text.placeholder"
          [class]="input + ' min-h-10 flex-1 resize-none py-2'"
          rows="2"
          maxlength="4000"
          [value]="c().draft()"
          [disabled]="busy()"
          (input)="c().draft.set($any($event.target).value)"
          (keydown)="onKey($event)"
        ></textarea>
        <button type="submit" [class]="main + ' self-end'" [disabled]="busy() || !c().draft().trim()">{{ text.send }}</button>
      </div>
      <bva-feedback [state]="c().action.state()" />
    </form>
  `,
})
export class WhatsappThread {
  readonly c = input.required<WhatsappChatsState>()
  private readonly end = viewChild<ElementRef<HTMLElement>>('end')
  protected readonly text = text
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly input = INPUT
  protected readonly busy = () => this.c().action.busy()
  protected readonly name = computed(() => chatLabel({ chatId: this.c().selected()!, name: this.c().chat()?.name ?? null }, text.unknown))
  protected readonly phone = computed(() => phoneOfChat(this.c().selected()!))
  protected readonly paused = computed(() => this.c().page()?.botPaused ?? this.c().chat()?.botPaused ?? false)
  constructor() {
    effect(() => this.c().endEl.set(this.end()?.nativeElement ?? null))
  }
  protected onKey(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void this.c().send()
    }
  }
}
