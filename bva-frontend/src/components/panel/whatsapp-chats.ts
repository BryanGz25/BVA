import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { WhatsappChatList } from './whatsapp-chat-list'
import { WhatsappThread } from './whatsapp-thread'
import { useWhatsappChats } from '../../hooks/useWhatsappChats'
import { panel } from '../../content/es'

/** Chats de WhatsApp: la lista a la izquierda y la conversación a la derecha (en el teléfono, una a la vez). */
@Component({
  selector: 'bva-whatsapp-chats',
  imports: [AdminCard, PanelState, WhatsappChatList, WhatsappThread],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (c.chats() === null) {
        <bva-panel-state [loading]="!c.listError()" [error]="c.listError()" (retry)="c.reload()" />
      } @else if (c.chats()!.length === 0) {
        <p class="m-0 rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{{ text.empty }}</p>
      } @else {
        <div class="grid h-[70vh] min-h-96 overflow-hidden rounded-md border border-edge md:grid-cols-[18rem_minmax(0,1fr)]">
          <nav [attr.aria-label]="text.list" [class]="(c.selected() ? 'hidden md:block' : 'block') + ' min-h-0 overflow-y-auto border-edge md:border-r'">
            <bva-whatsapp-chat-list [c]="c" />
          </nav>
          <section [class]="(c.selected() ? 'flex' : 'hidden md:flex') + ' min-h-0 flex-col'">
            @if (c.selected()) {
              <bva-whatsapp-thread [c]="c" />
            } @else {
              <p class="m-auto px-6 text-center text-sm text-dim">{{ text.pick }}</p>
            }
          </section>
        </div>
      }
    </bva-admin-card>
  `,
})
export class WhatsappChats {
  protected readonly text = panel.whatsapp.chats
  protected readonly c = useWhatsappChats()
}
