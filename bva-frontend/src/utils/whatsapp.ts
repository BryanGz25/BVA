/** Solo los dígitos de un chat de WhatsApp («50688887777@c.us» → «50688887777»); null si es un grupo. */
export function chatDigits(chatId: string): string | null {
  const [number, server] = chatId.split('@')
  if (server && server !== 'c.us' && server !== 's.whatsapp.net') return null
  const digits = (number ?? '').replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15 ? digits : null
}

/** Número legible: «+506 8888 7777» para Costa Rica; los demás, «+» y los dígitos. */
export function formatChat(chatId: string): string {
  const digits = chatDigits(chatId)
  if (!digits) return chatId
  if (digits.length === 11 && digits.startsWith('506')) return `+506 ${digits.slice(3, 7)} ${digits.slice(7)}`
  return `+${digits}`
}

/** Enlace que abre ese chat en WhatsApp (celular o WhatsApp Web) para responder desde ahí. */
export function replyLink(chatId: string): string | null {
  const digits = chatDigits(chatId)
  return digits ? `https://wa.me/${digits}` : null
}
