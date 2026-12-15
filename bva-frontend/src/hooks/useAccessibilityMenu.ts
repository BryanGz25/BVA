import { computed, inject, signal } from '@angular/core'
import { AccessibilityService, type TextSize } from '../context/accessibility'
import { hasWhatsapp } from '../config/site'
import { showsWhatsappButton } from '../config/routes'
import { useLocation } from './useRouter'

/**
 * Menú del botón de accesibilidad: abrirlo y cerrarlo, y cambiar cada preferencia (se guardan y se
 * aplican al instante en todo el sitio). `raised`: en las páginas con el botón de WhatsApp va encima
 * de él. Se llama en un contexto de inyección.
 */
export function useAccessibilityMenu() {
  const service = inject(AccessibilityService)
  const open = signal(false)
  const location = useLocation()
  return {
    raised: computed(() => hasWhatsapp && showsWhatsappButton(location.pathname())),
    open: open.asReadonly(),
    toggle: () => open.update((v) => !v),
    close: () => open.set(false),
    prefs: service.prefs.asReadonly(),
    setText: (text: TextSize) => service.update({ text }),
    flip: (key: 'contrast' | 'motion' | 'links') => service.update({ [key]: !service.prefs()[key] }),
    reset: () => service.reset(),
  }
}
