import { FINAL_TOOL, type AgentContext, type AgentDataPort, type ChatRequest, type LlmClient, type LlmResponse } from '../src/index.js'

/* ---------- IA simulada ---------- */

let callSeq = 0
export const call = (name: string, args: unknown) => ({
  id: `call_${++callSeq}`,
  type: 'function' as const,
  function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) },
})
export type Call = ReturnType<typeof call>

export const reply = (calls: Call[], content: string | null = null): LlmResponse => ({
  message: { content, tool_calls: calls.length ? calls : undefined },
  usage: { promptTokens: 10, completionTokens: 5, cacheHitTokens: 4 },
})
export const final = (output: unknown) => reply([call(FINAL_TOOL, output)])

/** IA simulada: devuelve las respuestas en orden y guarda lo que recibió. */
export function scriptedLlm(responses: Array<LlmResponse | Error>) {
  const requests: ChatRequest[] = []
  const llm: LlmClient = {
    async chat(request) {
      requests.push(structuredClone(request))
      const next = responses.shift()
      if (!next) throw new Error('sin más respuestas')
      if (next instanceof Error) throw next
      return next
    },
  }
  return { llm, requests, lastToolReply: () => String(requests.at(-1)?.messages.at(-1)?.content ?? '') }
}

/* ---------- Datos de una pyme de ejemplo ---------- */

export const calls: string[] = []

export const data: AgentDataPort = {
  async findCustomers(query) {
    calls.push(`findCustomers:${query}`)
    return [{ id: '1', fullName: 'Laura Mora', email: null, phone: '+50688881234', source: 'whatsapp' }]
  },
  async customerAppointments() {
    return [{ id: '50', startsAt: '2026-11-27T15:00:00.000Z', endsAt: '2026-11-27T15:45:00.000Z', status: 'scheduled', service: 'Limpieza dental', staff: 'Dra. Vargas' }]
  },
  async availableSlots(serviceName, from, to, staffName) {
    calls.push(`availableSlots:${serviceName}:${from.toISOString()}:${to.toISOString()}:${staffName ?? ''}`)
    return {
      servicio: 'Limpieza dental',
      duracionMin: 45,
      huecos: [
        { slotId: 'slot-1', fechaLocal: '2026-11-26', horaLocal: '09:00', profesional: 'Dra. Vargas' },
        { slotId: 'slot-2', fechaLocal: '2026-11-26', horaLocal: '10:30', profesional: 'Dra. Vargas' },
      ],
    }
  },
  async bookAppointment(booking) {
    calls.push(`bookAppointment:${booking.slotId}:${booking.phone}:${booking.name ?? ''}`)
    return { citaId: '77', servicio: 'Limpieza dental', fechaLocal: '2026-11-26', horaLocal: '09:00', profesional: 'Dra. Vargas', porAprobar: false }
  },
  async rescheduleAppointment(change) {
    calls.push(`rescheduleAppointment:${change.customerIds.join(',')}:${change.appointmentId}:${change.slotId}`)
    return { hecho: true, requierePersona: false, motivo: null, cita: { citaId: change.appointmentId, servicio: 'Limpieza dental', fechaLocal: '2026-11-26', horaLocal: '10:30', profesional: 'Dra. Vargas', porAprobar: false } }
  },
  async cancelAppointment(change) {
    calls.push(`cancelAppointment:${change.customerIds.join(',')}:${change.appointmentId}`)
    return { hecho: true, requierePersona: false, motivo: null, cita: null }
  },
  async searchCatalog(query) {
    calls.push(`searchCatalog:${query}`)
    return [{ kind: 'service', name: 'Limpieza dental', description: null, price: '25000.00', currency: 'CRC', detail: '45 min' }]
  },
  async salesSummary(from, to) {
    calls.push(`salesSummary:${from.toISOString()}:${to.toISOString()}`)
    return {
      from: from.toISOString(), to: to.toISOString(), orders: 2, paidSubtotal: '100.00', paidTax: '13.00', paidTotal: '113.00',
      byStatus: { paid: 2 }, byPaymentMethod: { sinpe: 2 }, truncated: false,
    }
  },
  async leadFunnel() { return { total: 4, byStatus: { new: 2, won: 2 } } },
  async appointmentStats() { return { total: 10, byStatus: { completed: 8, no_show: 2 } } },
  async listStaff() { return [{ fullName: 'Ana Rojas', specialty: 'Recepción', isActive: true }] },
  async createLead() { return { id: '9' } },
  async agentRunStats() { return { total: 12, byResult: { ok: 10, revisar: 2 }, byAgent: { facturas: 12 } } },
  async appointmentsBetween() {
    return [
      { id: '1', startsAt: '2026-11-25T15:00:00.000Z', endsAt: '2026-11-25T15:30:00.000Z', status: 'scheduled', service: 'Limpieza', staff: 'Dra. Vargas', customer: 'Laura Mora', phone: '+50688881234' },
      { id: '2', startsAt: '2026-11-25T16:00:00.000Z', endsAt: '2026-11-25T16:30:00.000Z', status: 'scheduled', service: 'Control', staff: null, customer: 'Pedro Solís', phone: null },
      { id: '3', startsAt: '2026-11-25T17:00:00.000Z', endsAt: '2026-11-25T17:30:00.000Z', status: 'cancelled', service: 'Control', staff: null, customer: 'Eva', phone: '+50670000000' },
    ]
  },
  async staleLeads() {
    return [
      { id: '7', fullName: 'Marta Quesada', status: 'qualified', source: 'web', estimatedValue: '900000.00', daysIdle: 12, notes: null, hasEmail: true, hasPhone: true },
      { id: '8', fullName: 'José Brenes', status: 'new', source: 'whatsapp', estimatedValue: null, daysIdle: 30, notes: null, hasEmail: false, hasPhone: false },
    ]
  },
  async productMovement() {
    return [
      { sku: 'CAF-1', name: 'Café 1 kg', price: '6000.00', stock: 10, unitsSold: 60, lastSaleAt: '2026-11-23T10:00:00.000Z' },
      { sku: 'TAZ-1', name: 'Taza', price: '3000.00', stock: 40, unitsSold: 0, lastSaleAt: null },
      { sku: 'FIL-1', name: 'Filtros', price: '1500.00', stock: 300, unitsSold: 30, lastSaleAt: '2026-11-20T10:00:00.000Z' },
    ]
  },
  async occupancy() {
    return [
      { name: 'Cabina Volcán', type: 'cabin', nightsBooked: 20, nightsAvailable: 31, occupancy: 64.5, bookings: 6, revenue: '1200000.00', currency: 'CRC' },
      { name: 'Cabina Río', type: 'cabin', nightsBooked: 5, nightsAvailable: 31, occupancy: 16.1, bookings: 2, revenue: '300000.00', currency: 'CRC' },
    ]
  },
  async dispatchesBetween() {
    return [
      { id: '11', reference: 'D-11', destination: 'Heredia', zone: 'Heredia', scheduledFor: '2026-11-25T14:00:00.000Z', windowEnd: null, weightKg: 1200, status: 'pending', vehicle: null, driver: null },
      { id: '12', reference: 'D-12', destination: 'Barva', zone: 'Heredia', scheduledFor: '2026-11-25T15:00:00.000Z', windowEnd: null, weightKg: 1500, status: 'pending', vehicle: null, driver: null },
      { id: '13', reference: 'D-13', destination: 'Cartago', zone: 'Cartago', scheduledFor: '2026-11-25T16:00:00.000Z', windowEnd: null, weightKg: 900, status: 'pending', vehicle: null, driver: null },
      { id: '14', reference: 'D-14', destination: 'Alajuela', zone: 'Alajuela', scheduledFor: '2026-11-25T16:00:00.000Z', windowEnd: null, weightKg: 100, status: 'delivered', vehicle: null, driver: null },
    ]
  },
  async fleet() {
    return {
      vehicles: [
        { id: '1', plate: 'C-111111', name: 'Isuzu', capacityKg: 3000, status: 'available' },
        { id: '2', plate: 'C-222222', name: 'Hino', capacityKg: 1000, status: 'available' },
        { id: '3', plate: 'C-333333', name: 'En taller', capacityKg: 5000, status: 'maintenance' },
      ],
      drivers: [
        { id: '1', fullName: 'Carlos Mora', status: 'available', licenseExpiresAt: '2027-05-01' },
        { id: '2', fullName: 'Luis Jiménez', status: 'available', licenseExpiresAt: null },
        { id: '3', fullName: 'Licencia Vencida', status: 'available', licenseExpiresAt: '2026-01-01' },
      ],
    }
  },
  async receivables() {
    return [
      { id: '21', customer: 'Ferretería Lara', number: 'F-21', issuedAt: '2026-09-01', dueDate: '2026-10-01', balance: '150000.00', currency: 'CRC', daysOverdue: 54, hasPhone: true, hasEmail: true },
      { id: '22', customer: 'Soda Doña Ana', number: 'F-22', issuedAt: '2026-11-01', dueDate: '2026-11-20', balance: '40000.00', currency: 'CRC', daysOverdue: 4, hasPhone: false, hasEmail: true },
      { id: '23', customer: 'Hotel Sol', number: 'F-23', issuedAt: '2026-10-15', dueDate: '2026-11-14', balance: '100.00', currency: 'USD', daysOverdue: 10, hasPhone: false, hasEmail: false },
      { id: '24', customer: 'Pulpería Mena', number: 'F-24', issuedAt: '2026-11-20', dueDate: '2026-11-27', balance: '10000.00', currency: 'CRC', daysOverdue: -3, hasPhone: true, hasEmail: false },
    ]
  },
  async overdueTotals() {
    return [
      { currency: 'CRC', balance: '190000.00', accounts: 2 },
      { currency: 'USD', balance: '100.00', accounts: 1 },
    ]
  },
  async exchangeRate() {
    calls.push('exchangeRate')
    return { date: '2026-11-24', buy: 440.9, sell: 445.2, source: 'BCCR' }
  },
  async weather(place, days) {
    calls.push(`weather:${place}:${days}`)
    return { place, region: null, days: [] }
  },
  async clientsHealth() {
    return [
      { tenant: 'Clínica Vida', status: 'active', industry: 'health', plan: 'pro', subscriptionStatus: 'past_due', periodEnd: '2026-11-30', daysToRenewal: 6, users: 4, licenses: 3, runs: 40, errors: 1, lastRunAt: null },
      { tenant: 'Tienda Sol', status: 'active', industry: 'ecommerce', plan: 'starter', subscriptionStatus: 'active', periodEnd: '2027-01-10', daysToRenewal: 47, users: 2, licenses: 2, runs: 120, errors: 0, lastRunAt: null },
    ]
  },
}

export const ctx: AgentContext = {
  tenantId: '3', tenantName: 'Clínica Vida', currency: 'CRC', timezone: 'America/Costa_Rica', now: new Date('2026-11-24T15:00:00Z'), data,
}
export const clock = { now: ctx.now, timezone: ctx.timezone }
