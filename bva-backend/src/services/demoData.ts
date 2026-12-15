import { AgentInputError } from 'bva-agents'
import type {
  AgentDataPort,
  BookingResult,
  ClientHealth,
  DispatchInfo,
  FleetInfo,
  PropertyOccupancy,
  SalesSummary,
  StaffInfo,
  StaleLead,
  CatalogItem,
  WeatherReport,
} from 'bva-agents'

/**
 * Datos ficticios para la demostración pública de los agentes. Ninguna empresa real participa: el
 * puerto de datos devuelve siempre lo mismo (relativo a la fecha de hoy) y no toca la base de datos.
 */

export const DEMO_TIMEZONE = 'America/Costa_Rica'
export const DEMO_COMPANIES = ['clinica', 'distribuidora', 'cabinas', 'bva'] as const
export type DemoCompanyId = (typeof DEMO_COMPANIES)[number]

const DAY_MS = 86_400_000

/** Fecha AAAA-MM-DD en Costa Rica, `offset` días después de hoy (o antes, si es negativo). */
export function localDay(now: Date, offset = 0): string {
  return new Date(now.getTime() + offset * DAY_MS).toLocaleDateString('en-CA', { timeZone: DEMO_TIMEZONE })
}

const money = (value: number) => value.toFixed(2)
const daysBetween = (from: Date, to: Date) => Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY_MS))
const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Todo lo que un agente puede pedir, vacío. Cada empresa de ejemplo reemplaza lo suyo. */
/** Cita de ejemplo a partir de un slotId de la agenda de demostración. */
function demoBooking(slotId: string, citaId: string): BookingResult {
  const match = /^demo-(\d{4}-\d{2}-\d{2})-(\d{2}:\d{2})$/.exec(slotId)
  if (!match) throw new AgentInputError('Ese hueco no existe: consulta disponibilidad de nuevo')
  return { citaId, servicio: 'Limpieza dental', fechaLocal: match[1]!, horaLocal: match[2]!, profesional: CLINIC_STAFF[0]?.fullName ?? null, porAprobar: false }
}

const empty: AgentDataPort = {
  findCustomers: async () => [],
  customerAppointments: async () => [],
  searchCatalog: async () => [],
  availableSlots: async () => ({ servicio: null, duracionMin: null, huecos: [] }),
  bookAppointment: async () => {
    throw new AgentInputError('La empresa de ejemplo no tiene agenda')
  },
  rescheduleAppointment: async () => ({ hecho: false, requierePersona: true, motivo: 'La empresa de ejemplo no tiene agenda', cita: null }),
  cancelAppointment: async () => ({ hecho: false, requierePersona: true, motivo: 'La empresa de ejemplo no tiene agenda', cita: null }),
  salesSummary: async (from, to) => ({
    from: from.toISOString(), to: to.toISOString(), orders: 0, paidSubtotal: '0.00', paidTax: '0.00', paidTotal: '0.00',
    byStatus: {}, byPaymentMethod: {}, truncated: false,
  }),
  leadFunnel: async () => ({ total: 0, byStatus: {} }),
  appointmentStats: async () => ({ total: 0, byStatus: {} }),
  listStaff: async () => [],
  createLead: async () => ({ id: '1' }),
  agentRunStats: async () => ({ total: 0, byResult: {}, byAgent: {} }),
  appointmentsBetween: async () => [],
  staleLeads: async () => [],
  productMovement: async () => [],
  occupancy: async () => [],
  dispatchesBetween: async () => [],
  fleet: async () => ({ vehicles: [], drivers: [] }),
  receivables: async () => [],
  overdueTotals: async () => [],
  exchangeRate: async () => ({ date: localDay(new Date()), buy: 506.4, sell: 512.9, source: 'Dato de ejemplo' }),
  weather: async (place) => ({ place, region: null, days: [] }),
  clientsHealth: async () => [],
}

/** Pedidos del rango: crecen un poco de un mes a otro para que el análisis tenga algo que contar. */
async function salesSummary(from: Date, to: Date): Promise<SalesSummary> {
  const days = daysBetween(from, to)
  const month = from.getUTCMonth()
  const orders = days * (6 + (month % 3))
  const total = days * (92_000 + 6_500 * (month % 4))
  const paid = Math.round(orders * 0.74)
  const shipped = Math.round(orders * 0.2)
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    orders,
    paidSubtotal: money(total / 1.13),
    paidTax: money(total - total / 1.13),
    paidTotal: money(total),
    byStatus: { paid: paid, shipped, pending: orders - paid - shipped },
    byPaymentMethod: { sinpe: Math.round(orders * 0.55), card: Math.round(orders * 0.3), cash: orders - Math.round(orders * 0.55) - Math.round(orders * 0.3) },
    truncated: false,
  }
}

/* ───────── Clínica dental ───────── */

const CLINIC_CATALOG: CatalogItem[] = [
  { kind: 'service', name: 'Limpieza dental', description: 'Profilaxis con ultrasonido y pulido', price: '25000.00', currency: 'CRC', detail: '45' },
  { kind: 'service', name: 'Consulta de valoración', description: 'Revisión completa y plan de tratamiento', price: '15000.00', currency: 'CRC', detail: '30' },
  { kind: 'service', name: 'Blanqueamiento dental', description: 'Blanqueamiento en consultorio, una sesión', price: '85000.00', currency: 'CRC', detail: '60' },
  { kind: 'service', name: 'Valoración de ortodoncia', description: 'Estudio y presupuesto de brackets o alineadores', price: '20000.00', currency: 'CRC', detail: '40' },
  { kind: 'service', name: 'Resina (empaste)', description: 'Restauración de una pieza con resina', price: '35000.00', currency: 'CRC', detail: '45' },
  { kind: 'service', name: 'Extracción simple', description: 'Extracción de una pieza sin complicaciones', price: '30000.00', currency: 'CRC', detail: '30' },
]

const CLINIC_STAFF: StaffInfo[] = [
  { fullName: 'Dra. Mariana Vargas', specialty: 'Odontología general', isActive: true },
  { fullName: 'Dr. Esteban Montero', specialty: 'Ortodoncia', isActive: true },
  { fullName: 'Ana Rojas', specialty: 'Recepción', isActive: true },
  { fullName: 'Kimberly Salas', specialty: 'Asistente dental', isActive: true },
]

const CLINIC_LEADS: StaleLead[] = [
  { id: '101', fullName: 'Marta Quesada', status: 'qualified', source: 'web', estimatedValue: '850000.00', daysIdle: 12, notes: 'Pidió presupuesto de ortodoncia para su hija', hasEmail: true, hasPhone: true },
  { id: '102', fullName: 'José Brenes', status: 'new', source: 'whatsapp', estimatedValue: null, daysIdle: 30, notes: null, hasEmail: false, hasPhone: false },
  { id: '103', fullName: 'Andrea Solano', status: 'contacted', source: 'instagram', estimatedValue: '85000.00', daysIdle: 9, notes: 'Quiere blanqueamiento antes de su boda', hasEmail: true, hasPhone: true },
  { id: '104', fullName: 'Familia Ugalde', status: 'qualified', source: 'referral', estimatedValue: '320000.00', daysIdle: 15, notes: 'Cuatro personas, limpieza y valoración', hasEmail: false, hasPhone: true },
  { id: '105', fullName: 'Roberto Chaves', status: 'contacted', source: 'facebook', estimatedValue: '35000.00', daysIdle: 21, notes: null, hasEmail: true, hasPhone: false },
  { id: '106', fullName: 'Daniela Pineda', status: 'new', source: 'web', estimatedValue: '25000.00', daysIdle: 8, notes: 'Preguntó por horarios de sábado', hasEmail: true, hasPhone: true },
]

const clinica: Partial<AgentDataPort> = {
  salesSummary,
  searchCatalog: async (query, limit) => {
    const words = fold(query ?? '').split(/\s+/).filter((word) => word.length > 2)
    const found = CLINIC_CATALOG.filter((item) => words.some((word) => fold(`${item.name} ${item.description ?? ''}`).includes(word)))
    return (found.length ? found : CLINIC_CATALOG).slice(0, limit)
  },
  listStaff: async () => CLINIC_STAFF,
  // Agenda de ejemplo: de lunes a viernes, 08:00 a 17:00 (Costa Rica), un hueco cada hora y media.
  availableSlots: async (serviceName, from, to) => {
    const service = CLINIC_CATALOG.find((item) => item.kind === 'service' && fold(item.name).includes(fold(serviceName).split(/\s+/)[0] ?? ''))
    if (!service) return { servicio: null, duracionMin: null, huecos: [] }
    const huecos = []
    for (let day = localDay(from); day <= localDay(new Date(to.getTime() - 1)) && huecos.length < 6; day = localDay(new Date(`${day}T18:00:00Z`), 1)) {
      if ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) continue
      for (const hora of ['08:00', '09:30', '11:00', '14:00', '15:30']) {
        if (huecos.length < 6) huecos.push({ slotId: `demo-${day}-${hora}`, fechaLocal: day, horaLocal: hora, profesional: CLINIC_STAFF[0]?.fullName ?? null })
      }
    }
    return { servicio: service.name, duracionMin: 45, huecos }
  },
  // Demostración: responde como si agendara, sin guardar nada (los slotId son «demo-fecha-hora»).
  bookAppointment: async ({ slotId }) => demoBooking(slotId, '9101'),
  rescheduleAppointment: async ({ appointmentId, slotId }) => ({ hecho: true, requierePersona: false, motivo: null, cita: demoBooking(slotId, appointmentId) }),
  cancelAppointment: async () => ({ hecho: true, requierePersona: false, motivo: null, cita: null }),
  createLead: async () => ({ id: '9001' }),
  leadFunnel: async (from, to) => {
    const total = Math.round(daysBetween(from, to) * 0.9) + 3
    const won = Math.round(total * 0.3)
    return { total, byStatus: { won, qualified: Math.round(total * 0.25), contacted: Math.round(total * 0.25), new: total - won - 2 * Math.round(total * 0.25) } }
  },
  appointmentStats: async (from, to) => {
    const total = daysBetween(from, to) * 5
    const completed = Math.round(total * 0.8)
    const noShow = Math.round(total * 0.08)
    return { total, byStatus: { completed, no_show: noShow, cancelled: total - completed - noShow } }
  },
  staleLeads: async (idleSince, limit) => {
    const idle = Math.floor((Date.now() - idleSince.getTime()) / DAY_MS)
    return CLINIC_LEADS.filter((lead) => lead.daysIdle >= idle).slice(0, limit)
  },
  agentRunStats: async () => ({ total: 184, byResult: { ok: 161, revisar: 21, error: 2 }, byAgent: { atencion: 97, citas: 41, rag: 30, facturas: 16 } }),
}

/* ───────── Distribuidora con reparto ───────── */

const DISTRIBUTOR_STAFF: StaffInfo[] = [
  { fullName: 'Carlos Mora', specialty: 'Conductor', isActive: true },
  { fullName: 'Luis Araya', specialty: 'Conductor', isActive: true },
  { fullName: 'María Fernanda Solís', specialty: 'Conductora', isActive: true },
  { fullName: 'Karla Jiménez', specialty: 'Contabilidad', isActive: true },
  { fullName: 'Pablo Chacón', specialty: 'Bodega', isActive: true },
  { fullName: 'Silvia Barrantes', specialty: 'Ventas', isActive: true },
]

/** Los despachos de un día: la fecha sale del rango que pide el agente (medianoche de Costa Rica). */
function dispatchesOf(from: Date): DispatchInfo[] {
  const at = (hour: number) => new Date(from.getTime() + hour * 3_600_000).toISOString()
  const base = { status: 'pending', vehicle: null, driver: null }
  return [
    { id: '501', reference: 'DSP-2301', destination: 'Supermercado Fresh, Escazú', zone: 'Escazú', scheduledFor: at(8), windowEnd: at(10), weightKg: 850, ...base },
    { id: '502', reference: 'DSP-2302', destination: 'Pulpería Don Chepe, Santa Ana', zone: 'Santa Ana', scheduledFor: at(9), windowEnd: at(12), weightKg: 300, ...base },
    { id: '503', reference: 'DSP-2303', destination: 'Restaurante El Fogón, Escazú', zone: 'Escazú', scheduledFor: at(9.5), windowEnd: at(11), weightKg: 420, status: 'assigned', vehicle: 'C-111111', driver: 'Carlos Mora' },
    { id: '504', reference: 'DSP-2304', destination: 'Abastecedor La Esperanza, Heredia', zone: 'Heredia', scheduledFor: at(10), windowEnd: at(14), weightKg: 600, ...base },
    { id: '505', reference: 'DSP-2305', destination: 'Cafetería Aroma, Heredia', zone: 'Heredia', scheduledFor: at(11), windowEnd: at(15), weightKg: null, ...base },
    { id: '506', reference: 'DSP-2306', destination: 'Mayoreo Alajuela Centro', zone: 'Alajuela', scheduledFor: at(13), windowEnd: at(17), weightKg: 1800, ...base },
    { id: '507', reference: 'DSP-2307', destination: 'Panadería Las Delicias, Alajuela', zone: 'Alajuela', scheduledFor: at(14), windowEnd: at(16), weightKg: 350, ...base },
  ]
}

const FLEET = (): FleetInfo => ({
  vehicles: [
    { id: '1', plate: 'C-111111', name: 'Hino 300', capacityKg: 2000, status: 'available' },
    { id: '2', plate: 'M-222222', name: 'Isuzu NPR', capacityKg: 3500, status: 'available' },
    { id: '3', plate: 'CL-333333', name: 'Toyota Hilux', capacityKg: 900, status: 'available' },
    { id: '4', plate: 'BCD-444', name: 'Mitsubishi Canter', capacityKg: 3000, status: 'maintenance' },
  ],
  drivers: [
    { id: '1', fullName: 'Carlos Mora', status: 'available', licenseExpiresAt: localDay(new Date(), 400) },
    { id: '2', fullName: 'Luis Araya', status: 'available', licenseExpiresAt: localDay(new Date(), 240) },
    { id: '3', fullName: 'María Fernanda Solís', status: 'available', licenseExpiresAt: localDay(new Date(), 20) },
    { id: '4', fullName: 'Jorge Villalobos', status: 'unavailable', licenseExpiresAt: localDay(new Date(), 300) },
  ],
})

const RAINY = (place: string, region: string): WeatherReport => ({
  place,
  region,
  days: [0, 1, 2].map((offset) => ({
    date: localDay(new Date(), offset),
    summary: offset === 1 ? 'Lluvias fuertes por la tarde' : 'Nublado con lluvias aisladas',
    tempMax: 27 - offset,
    tempMin: 18,
    rainProbability: offset === 1 ? 75 : 40,
  })),
})

const distribuidora: Partial<AgentDataPort> = {
  salesSummary,
  listStaff: async () => DISTRIBUTOR_STAFF,
  dispatchesBetween: async (from) => dispatchesOf(from),
  fleet: async () => FLEET(),
  weather: async (place) => RAINY(place, 'San José'),
}

/* ───────── Cabinas turísticas ───────── */

const cabinas: Partial<AgentDataPort> = {
  occupancy: async (from, to): Promise<PropertyOccupancy[]> => {
    const nights = daysBetween(from, to) + 1
    const row = (name: string, type: string, share: number, bookings: number, rate: number): PropertyOccupancy => {
      const booked = Math.round(nights * share)
      return { name, type, nightsBooked: booked, nightsAvailable: nights, occupancy: Math.round((booked / nights) * 1000) / 10, bookings, revenue: money(booked * rate), currency: 'USD' }
    }
    return [
      row('Cabaña Volcán', 'cabaña', 0.78, 9, 140),
      row('Cabaña Río', 'cabaña', 0.55, 7, 120),
      row('Suite Jardín', 'suite', 0.92, 6, 95),
      row('Casa Familiar', 'casa', 0.28, 3, 210),
    ]
  },
  weather: async (place) => ({
    place,
    region: 'Alajuela',
    days: [0, 1, 2, 3].map((offset) => ({
      date: localDay(new Date(), offset),
      summary: offset < 2 ? 'Soleado en la mañana, lluvias por la tarde' : 'Parcialmente nublado',
      tempMax: 29,
      tempMin: 20,
      rainProbability: offset < 2 ? 55 : 30,
    })),
  }),
}

/* ───────── Panel interno de BVA ───────── */

const bva: Partial<AgentDataPort> = {
  clientsHealth: async (): Promise<ClientHealth[]> => {
    const iso = (offset: number) => new Date(Date.now() + offset * DAY_MS).toISOString()
    const base = { status: 'active', subscriptionStatus: 'active' as string | null }
    return [
      { tenant: 'Clínica Dental Sonrisa', industry: 'salud', plan: 'growth', periodEnd: iso(21), daysToRenewal: 21, users: 6, licenses: 4, runs: 212, errors: 3, lastRunAt: iso(0), ...base },
      { tenant: 'Distribuidora La Meseta', industry: 'comercio', plan: 'pro', periodEnd: iso(5), daysToRenewal: 5, users: 9, licenses: 7, runs: 38, errors: 1, lastRunAt: iso(-2), ...base },
      { tenant: 'Cabinas Río Verde', industry: 'turismo', plan: null, periodEnd: iso(4), daysToRenewal: 4, users: 2, licenses: 2, runs: 14, errors: 0, lastRunAt: iso(-1), status: 'trial', subscriptionStatus: null },
      { tenant: 'Taller Hermanos Rojas', industry: 'servicios', plan: 'starter', periodEnd: iso(-6), daysToRenewal: -6, users: 3, licenses: 1, runs: 9, errors: 2, lastRunAt: iso(-11), status: 'active', subscriptionStatus: 'past_due' },
      { tenant: 'Consultora Andina', industry: 'servicios', plan: 'growth', periodEnd: iso(40), daysToRenewal: 40, users: 5, licenses: 4, runs: 305, errors: 28, lastRunAt: iso(0), ...base },
      { tenant: 'Salón Bella Vida', industry: 'salud', plan: 'starter', periodEnd: iso(12), daysToRenewal: 12, users: 2, licenses: 3, runs: 2, errors: 0, lastRunAt: iso(-19), ...base },
    ]
  },
}

const COMPANIES: Record<DemoCompanyId, Partial<AgentDataPort>> = { clinica, distribuidora, cabinas, bva }

/** Puerto de datos de una empresa ficticia: lo que ella no tiene responde vacío, nunca error. */
export const createDemoPort = (company: DemoCompanyId): AgentDataPort => ({ ...empty, ...COMPANIES[company] })
