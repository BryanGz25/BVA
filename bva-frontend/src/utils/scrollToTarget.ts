const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Anillo breve que marca el destino de un enlace con ancla (la animación la define el tema).
const HIGHLIGHT_CLASSES = [
  'outline',
  'outline-3',
  'outline-[rgba(47,91,255,0.6)]',
  'outline-offset-8',
  'rounded-md',
  'animate-target-pulse',
]

/**
 * Lleva la vista al elemento con ese id y lo resalta un instante.
 * @returns false si el elemento todavía no existe (la página puede estar cargando)
 */
export function scrollToTarget(id: string): boolean {
  const element = document.getElementById(id)
  if (!element) return false
  element.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  element.classList.add(...HIGHLIGHT_CLASSES)
  element.addEventListener('animationend', () => element.classList.remove(...HIGHLIGHT_CLASSES), {
    once: true,
  })
  return true
}
