import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { showsWhatsappButton } from '../../config/routes'
import { layout } from '../../content/es'
import { WhatsappIcon } from '../ui/whatsapp-icon'
import { useLocation } from '../../hooks/useRouter'

/**
 * Burbuja flotante verde con el logotipo de WhatsApp. Solo con un número configurado, y nunca en
 * /contacto (ya están los datos), los asistentes, el ingreso ni los paneles (ver config/routes.ts).
 */
@Component({
  selector: 'bva-whatsapp-button',
  imports: [WhatsappIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (visible()) {
      <a
        [href]="url"
        target="_blank"
        rel="noopener noreferrer"
        class="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex size-16 animate-[rise_500ms_var(--ease-brand)_1s_both] items-center justify-center rounded-full bg-[#25D366] text-white no-underline shadow-[0_10px_28px_-6px_rgba(37,211,102,0.65)] transition-[transform,background-color] duration-160 ease-brand hover:-translate-y-1 hover:bg-[#1ebe5b] active:scale-95"
        [attr.aria-label]="label"
      >
        <bva-whatsapp-icon className="size-8.5" />
      </a>
    }
  `,
})
export class WhatsappButton {
  private readonly location = useLocation()
  protected readonly url = hasWhatsapp ? whatsappUrl() : ''
  protected readonly label = layout.whatsappButton
  protected readonly visible = computed(() => hasWhatsapp && showsWhatsappButton(this.location.pathname()))
}
