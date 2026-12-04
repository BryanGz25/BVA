import { describe, expect, it } from 'vitest'
import { chatDigits, formatChat, replyLink } from './whatsapp'
import { tabsFor } from './tenantPanel'

describe('chats de WhatsApp', () => {
  it('muestra el número de Costa Rica legible y otros con su código', () => {
    expect(formatChat('50688887777@c.us')).toBe('+506 8888 7777')
    expect(formatChat('5215512345678@c.us')).toBe('+5215512345678')
  })

  it('arma el enlace para responder desde WhatsApp', () => {
    expect(replyLink('50688887777@c.us')).toBe('https://wa.me/50688887777')
    expect(replyLink('50688887777@s.whatsapp.net')).toBe('https://wa.me/50688887777')
  })

  it('un grupo o un id raro no se convierte en enlace', () => {
    expect(chatDigits('120363000000@g.us')).toBeNull()
    expect(replyLink('120363000000@g.us')).toBeNull()
    expect(formatChat('120363000000@g.us')).toBe('120363000000@g.us')
    expect(replyLink('123@c.us')).toBeNull()
  })

  it('la pestaña la ven dueño, administrador y colaborador, con el módulo de agentes', () => {
    expect(tabsFor('owner')).not.toContain('whatsapp')
    for (const role of ['owner', 'admin', 'agent'] as const) expect(tabsFor(role, ['ai_agents'])).toContain('whatsapp')
    expect(tabsFor('viewer', ['ai_agents'])).not.toContain('whatsapp')
  })
})
