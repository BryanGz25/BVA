import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { WhatsappChats } from './whatsapp-chats'
import { WhatsappRules } from './whatsapp-rules'
import { WhatsappConnection } from './whatsapp-connection'
import { useWhatsappConnection } from '../../hooks/useWhatsappConnection'
import { panelWhatsappBase } from '../../services/whatsappConnectionService'
import type { TenantRole } from '../../services/tenantPanelService'

/** Número conectado: solo se monta para quien puede manejarlo (el servidor lo exige igual). */
@Component({
  selector: 'bva-managed-connection',
  imports: [WhatsappConnection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<bva-whatsapp-connection [c]="c" />`,
})
export class ManagedConnection {
  protected readonly c = useWhatsappConnection(() => panelWhatsappBase)
}

/**
 * Pestaña WhatsApp: los chats para el equipo y, para dueño y administrador, el número conectado
 * y las respuestas automáticas.
 */
@Component({
  selector: 'bva-panel-whatsapp',
  imports: [ManagedConnection, WhatsappChats, WhatsappRules],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (manages()) {
      <bva-managed-connection />
    }
    <bva-whatsapp-chats />
    @if (manages()) {
      <bva-whatsapp-rules />
    }
  `,
})
export class PanelWhatsapp {
  readonly role = input.required<TenantRole>()
  protected readonly manages = computed(() => this.role() === 'owner' || this.role() === 'admin')
}
