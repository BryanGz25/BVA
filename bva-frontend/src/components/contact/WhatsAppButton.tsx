import { useLocation } from 'react-router-dom'
import { whatsappUrl } from '../../config/site'
import { PATHS } from '../../routing/paths'

/**
 * Burbuja flotante verde con el logotipo de WhatsApp. No aparece en /contacto, donde ya están
 * los datos, ni en los asistentes, el ingreso o el panel de administración, donde estorba.
 */
const HIDDEN_ON: readonly string[] = [
  PATHS.contact,
  PATHS.blankPreview,
  PATHS.modularPlan,
  PATHS.login,
  PATHS.register,
  PATHS.forgotPassword,
  PATHS.resetPassword,
  PATHS.admin,
]

export default function WhatsAppButton() {
  const { pathname } = useLocation()
  if (HIDDEN_ON.includes(pathname)) return null

  return (
    <a
      href={whatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex size-16 animate-[rise_500ms_var(--ease-brand)_1s_both] items-center justify-center rounded-full bg-[#25D366] text-white no-underline shadow-[0_10px_28px_-6px_rgba(37,211,102,0.65)] transition-[transform,background-color] duration-[160ms] ease-brand hover:-translate-y-1 hover:bg-[#1ebe5b] active:scale-95"
      aria-label="Escríbanos por WhatsApp (se abre en otra pestaña)"
    >
      <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" fill="currentColor">
        <path d="M16.04 3C8.84 3 3 8.83 3 16.02c0 2.3.6 4.55 1.74 6.53L3 29l6.62-1.7a13.02 13.02 0 0 0 6.42 1.64h.01c7.19 0 13.03-5.83 13.03-13.02C29.08 8.83 23.23 3 16.04 3Zm0 23.7h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.23-3.93 1.01 1.05-3.83-.26-.4a10.74 10.74 0 0 1-1.65-5.73c0-5.95 4.85-10.8 10.82-10.8 2.89 0 5.6 1.12 7.64 3.17a10.72 10.72 0 0 1 3.16 7.64c0 5.96-4.86 10.67-10.92 10.67Zm5.93-8.1c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.74.17-.22.33-.85 1.06-1.04 1.28-.19.22-.38.24-.7.08-.33-.16-1.38-.51-2.63-1.62-.97-.87-1.63-1.94-1.82-2.27-.19-.33-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.22-.33.33-.55.11-.22.05-.41-.03-.57-.08-.16-.74-1.78-1.01-2.44-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.57.08-.87.41-.3.33-1.14 1.11-1.14 2.72 0 1.6 1.17 3.15 1.33 3.37.16.22 2.3 3.51 5.57 4.93.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.41.19-1.55-.08-.14-.3-.22-.63-.38Z" />
      </svg>
    </a>
  )
}
