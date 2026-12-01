import { describe, expect, it } from 'vitest'
import { AGENT_OFFERS, AGENT_PACKS, AGENT_SECTORS } from '../config/agents'
import { agents as text } from '../content/es'
import { agentsFor, packSavings, packSum } from './agents'

describe('catálogo de agentes', () => {
  it('cada agente y paquete tiene sus textos, y los paquetes solo usan agentes que existen', () => {
    const ids = new Set(AGENT_OFFERS.map((a) => a.id))
    for (const a of AGENT_OFFERS) expect(text.items[a.id as keyof typeof text.items]?.name, a.id).toBeTruthy()
    for (const p of AGENT_PACKS) {
      expect(text.packs[p.id as keyof typeof text.packs], p.id).toBeTruthy()
      p.agents.forEach((id) => expect(ids.has(id), `${p.id}:${id}`).toBe(true))
    }
    for (const s of AGENT_SECTORS) expect(agentsFor(s).length, s).toBeGreaterThan(0)
  })

  it('los paquetes ahorran lo que dice la cartera de Víctor', () => {
    const pack = (id: string) => AGENT_PACKS.find((p) => p.id === id)!
    expect(packSum(pack('salud'))).toBe(69_600)
    expect(packSavings(pack('salud'))).toBe(23) // 24 % redondeado; aquí hacia abajo para no prometer de más
    expect(packSum(pack('todo'))).toBe(252_500)
    expect(packSavings(pack('todo'))).toBe(40)
  })

  it('filtra por sector', () => {
    expect(agentsFor('todos')).toHaveLength(15)
    expect(agentsFor('turismo').map((a) => a.id)).toEqual(expect.arrayContaining(['reservas', 'atencion']))
  })
})
