import { useCallback, useState } from 'react'

export type ChatMessage = { from: 'cliente' | 'agente'; text: string }
export type SiteLegalDoc = 'privacidad' | 'cookies' | 'ia'

/**
 * Lo que un visitante puede hacer en la página de ejemplo de un cliente: agregar al carrito,
 * reservar cita u hospedaje, dejar sus datos y conversar con el agente. Todo es local.
 */
export function useSiteDemo(greeting: string) {
  const [cart, setCart] = useState<string[]>([])
  const [booking, setBooking] = useState({ service: 0, day: 0, time: 1, done: false })
  const [rooms, setRooms] = useState<string[]>([])
  const [leadSent, setLeadSent] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([{ from: 'agente', text: greeting }])
  const [leadConsent, setLeadConsent] = useState(false)
  const [leadError, setLeadError] = useState(false)
  /** Documento legal abierto en el pie de la página del cliente. */
  const [legal, setLegal] = useState<SiteLegalDoc | null>(null)

  const toggleLeadConsent = useCallback(() => {
    setLeadConsent((v) => !v)
    setLeadError(false)
  }, [])
  const openLegal = useCallback((doc: SiteLegalDoc) => setLegal((current) => (current === doc ? null : doc)), [])
  const closeLegal = useCallback(() => setLegal(null), [])

  const addToCart = useCallback((name: string) => {
    setCart((list) => (list.includes(name) ? list : [...list, name]))
  }, [])

  const pick = useCallback((key: 'service' | 'day' | 'time', index: number) => {
    setBooking((b) => ({ ...b, [key]: index, done: false }))
  }, [])

  const confirmBooking = useCallback(() => setBooking((b) => ({ ...b, done: true })), [])
  const bookRoom = useCallback(
    (name: string) => setRooms((list) => (list.includes(name) ? list : [...list, name])),
    [],
  )
  // Sin consentimiento no se envía (Ley 8968): la página del cliente pide la misma autorización que BVA.
  const sendLead = useCallback(() => {
    if (!leadConsent) {
      setLeadError(true)
      return
    }
    setLeadSent(true)
  }, [leadConsent])
  const toggleChat = useCallback(() => setChatOpen((v) => !v), [])
  const ask = useCallback((question: string, answer: string) => {
    setMessages((list) => {
      const next: ChatMessage[] = [
        ...list,
        { from: 'cliente', text: question },
        { from: 'agente', text: answer },
      ]
      return next.slice(-8)
    })
  }, [])

  return {
    cart,
    addToCart,
    booking,
    pick,
    confirmBooking,
    rooms,
    bookRoom,
    leadSent,
    sendLead,
    leadConsent,
    leadError,
    toggleLeadConsent,
    legal,
    openLegal,
    closeLegal,
    chatOpen,
    toggleChat,
    messages,
    ask,
  }
}

export type SiteDemo = ReturnType<typeof useSiteDemo>
