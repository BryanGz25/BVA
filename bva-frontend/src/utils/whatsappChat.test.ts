import { describe, expect, it } from 'vitest'
import { chatFilterCounts, chatLabel, filterChats, mergeMessages, phoneOfChat, waitsForPerson } from './whatsappChat'
import type { ChatMessage } from '../services/whatsappService'

const msg = (id: string, extra: Partial<ChatMessage> = {}): ChatMessage =>
  ({ id, direction: 'in', sender: 'customer', text: id, status: 'sent', handled: false, at: '2026-12-08T17:00:00Z', ...extra })

it('muestra el número solo de un chat @c.us y si no hay nombre usa el genérico', () => {
  expect(phoneOfChat('50688887777@c.us')).toBe('+50688887777')
  expect(phoneOfChat('123456789@lid')).toBeNull()
  expect(chatLabel({ chatId: '123456789@lid', name: null }, 'Contacto')).toBe('Contacto')
  expect(chatLabel({ chatId: '50688887777@c.us', name: 'Ana' }, 'Contacto')).toBe('Ana')
})

it('une páginas sin repetir y en orden de llegada', () => {
  const merged = mergeMessages([msg('9'), msg('10')], [msg('10', { text: 'nuevo' }), msg('11'), msg('8')])
  expect(merged.map((m) => m.id)).toEqual(['8', '9', '10', '11'])
  expect(merged[2]!.text).toBe('nuevo')
})

it('espera a una persona solo lo del cliente sin respuesta ni atención', () => {
  expect(waitsForPerson(msg('1', { status: 'review' }))).toBe(true)
  expect(waitsForPerson(msg('2', { status: 'review', handled: true }))).toBe(false)
  expect(waitsForPerson(msg('3', { status: 'sent' }))).toBe(false)
  expect(waitsForPerson(msg('4', { direction: 'out', status: 'disabled' }))).toBe(false)
})

describe('filtros de chats', () => {
  const chat = (chatId: string, toAttend: number, sender: 'customer' | 'bot' | 'person' | 'phone') =>
    ({ chatId, name: null, last: { text: 'x', direction: sender === 'customer' ? 'in' : 'out', sender, at: '2026-12-11T10:00:00Z' }, toAttend, botPaused: false }) as const
  const chats = [chat('a', 2, 'customer'), chat('b', 0, 'bot'), chat('c', 0, 'person'), chat('d', 1, 'bot')]

  it('separa lo que espera a una persona de lo que respondió la IA, sin cambiar el orden', () => {
    expect(filterChats(chats, 'all').map((c) => c.chatId)).toEqual(['a', 'b', 'c', 'd'])
    expect(filterChats(chats, 'person').map((c) => c.chatId)).toEqual(['a', 'd'])
    expect(filterChats(chats, 'ai').map((c) => c.chatId)).toEqual(['b'])
    expect(chatFilterCounts(chats)).toEqual({ all: 4, person: 2, ai: 1 })
  })
})
