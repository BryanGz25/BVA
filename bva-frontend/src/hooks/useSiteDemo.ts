import { signal } from '@angular/core'

export type ChatMessage = { from: 'cliente' | 'agente'; text: string }
export type SiteLegalDoc = 'privacidad' | 'cookies' | 'ia'

/**
 * Lo que un visitante puede hacer en la página de ejemplo de un cliente: agregar al carrito,
 * reservar cita u hospedaje, dejar sus datos y conversar con el agente. Todo es local.
 */
export function useSiteDemo(greeting: string) {
  const cart = signal<string[]>([])
  const booking = signal({ service: 0, day: 0, time: 1, done: false })
  const rooms = signal<string[]>([])
  const chatOpen = signal(false)
  const messages = signal<ChatMessage[]>([{ from: 'agente', text: greeting }])
  /** Documento legal abierto en el pie de la página del cliente. */
  const legal = signal<SiteLegalDoc | null>(null)

  return {
    cart: cart.asReadonly(),
    addToCart: (name: string) => cart.update((list) => (list.includes(name) ? list : [...list, name])),
    booking: booking.asReadonly(),
    pick: (key: 'service' | 'day' | 'time', index: number) => booking.update((b) => ({ ...b, [key]: index, done: false })),
    confirmBooking: () => booking.update((b) => ({ ...b, done: true })),
    rooms: rooms.asReadonly(),
    bookRoom: (name: string) => rooms.update((list) => (list.includes(name) ? list : [...list, name])),
    legal: legal.asReadonly(),
    openLegal: (doc: SiteLegalDoc) => legal.update((current) => (current === doc ? null : doc)),
    closeLegal: () => legal.set(null),
    chatOpen: chatOpen.asReadonly(),
    toggleChat: () => chatOpen.update((v) => !v),
    messages: messages.asReadonly(),
    ask: (question: string, answer: string) =>
      messages.update((list) => [...list, { from: 'cliente' as const, text: question }, { from: 'agente' as const, text: answer }].slice(-8)),
  }
}

export type SiteDemo = ReturnType<typeof useSiteDemo>
