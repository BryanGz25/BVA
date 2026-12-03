import { useLocation } from 'react-router-dom'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { showsWhatsappButton } from '../../config/routes'
import { layout } from '../../content/es'
import WhatsAppIcon from '../ui/WhatsAppIcon'

/**
 * Burbuja flotante verde con el logotipo de WhatsApp. Solo con un número configurado, y nunca en
 * /contacto (ya están los datos), los asistentes, el ingreso ni los paneles (ver config/routes.ts).
 */
export default function WhatsAppButton() {
  const { pathname } = useLocation()
  if (!hasWhatsapp || !showsWhatsappButton(pathname)) return null

  return (
    <a
      href={whatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex size-16 animate-[rise_500ms_var(--ease-brand)_1s_both] items-center justify-center rounded-full bg-[#25D366] text-white no-underline shadow-[0_10px_28px_-6px_rgba(37,211,102,0.65)] transition-[transform,background-color] duration-160 ease-brand hover:-translate-y-1 hover:bg-[#1ebe5b] active:scale-95"
      aria-label={layout.whatsappButton}
    >
      <WhatsAppIcon className="size-8.5" />
    </a>
  )
}
