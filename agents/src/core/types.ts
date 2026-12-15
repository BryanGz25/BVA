/** Roles de la base de datos (ver bva-backend/src/models/User.ts). */
export type Role = 'owner' | 'admin' | 'agent' | 'viewer'

/** Resultado de una ejecución, igual que `ejecuciones_agente.resultado` en el modelo de datos. */
export type RunResult = 'ok' | 'revisar' | 'error'

/** Esquema JSON (subconjunto) para entradas de herramientas y salidas de agentes. */
export type JsonSchema = {
  type?: 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'null' | Array<'string' | 'number' | 'integer' | 'boolean' | 'null'>
  description?: string
  properties?: Record<string, JsonSchema>
  required?: string[]
  items?: JsonSchema
  enum?: Array<string | number | boolean | null>
  minItems?: number
  maxItems?: number
  additionalProperties?: boolean
}

/* ---------- Datos que el backend entrega a los agentes ---------- */

export type CustomerInfo = {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  source: string
}

export type AppointmentInfo = {
  id: string
  startsAt: string
  endsAt: string
  status: string
  service: string | null
  staff: string | null
}

export type CatalogItem = {
  kind: 'product' | 'service'
  name: string
  description: string | null
  price: string
  currency: string
  /** Duración en minutos (servicios) o existencias (productos). */
  detail: string | null
}

export type SalesSummary = {
  from: string
  to: string
  orders: number
  /** Suma de pedidos pagados, enviados o entregados. */
  paidSubtotal: string
  paidTax: string
  paidTotal: string
  byStatus: Record<string, number>
  byPaymentMethod: Record<string, number>
  /** true si había más pedidos de los que se pudieron sumar. */
  truncated: boolean
}

export type CountSummary = { total: number; byStatus: Record<string, number> }

export type StaffInfo = { fullName: string; specialty: string | null; isActive: boolean }

export type NewLead = {
  fullName: string
  email?: string | null
  phone?: string | null
  source: 'web' | 'whatsapp' | 'facebook' | 'instagram' | 'referral' | 'other'
  notes?: string | null
}

export type AgentRunStats = { total: number; byResult: Record<string, number>; byAgent: Record<string, number> }

/** Cita con el contacto del cliente (para confirmarla). */
export type AppointmentDetail = AppointmentInfo & {
  customer: string
  phone: string | null
  /** Cita «por aprobar»: todavía no se le confirma al cliente. */
  porAprobar?: boolean
  /** La agendó hace poco el bot de WhatsApp: el cliente ya recibió la confirmación en el chat. */
  recienAgendada?: boolean
}

export type StaleLead = {
  id: string
  fullName: string
  status: string
  source: string
  estimatedValue: string | null
  daysIdle: number
  notes: string | null
  hasEmail: boolean
  hasPhone: boolean
}

export type ProductMovement = {
  sku: string
  name: string
  price: string
  stock: number
  /** Unidades vendidas en el periodo (pedidos pagados, enviados o entregados). */
  unitsSold: number
  lastSaleAt: string | null
}

export type PropertyOccupancy = {
  name: string
  type: string
  nightsBooked: number
  nightsAvailable: number
  /** Porcentaje 0 a 100. */
  occupancy: number
  bookings: number
  revenue: string
  currency: string
}

export type DispatchInfo = {
  id: string
  reference: string
  destination: string
  zone: string | null
  scheduledFor: string
  windowEnd: string | null
  weightKg: number | null
  status: string
  vehicle: string | null
  driver: string | null
}

export type FleetInfo = {
  vehicles: Array<{ id: string; plate: string; name: string; capacityKg: number | null; status: string }>
  drivers: Array<{ id: string; fullName: string; status: string; licenseExpiresAt: string | null }>
}

export type ReceivableInfo = {
  id: string
  customer: string
  number: string
  issuedAt: string
  dueDate: string
  balance: string
  currency: string
  /** Negativo si todavía no vence. */
  daysOverdue: number
  hasPhone: boolean
  hasEmail: boolean
}

/** Total vencido de UNA moneda, sobre todas las cuentas abiertas (no solo las que se listan). */
export type OverdueTotal = { currency: string; balance: string; accounts: number }

export type ExchangeRate = { date: string; buy: number; sell: number; source: string }

export type WeatherDay = { date: string; summary: string; tempMax: number; tempMin: number; rainProbability: number | null }
export type WeatherReport = { place: string; region: string | null; days: WeatherDay[] }

/** Hueco libre de la agenda, en hora LOCAL de la empresa. `slotId` es opaco, de esta empresa y caduca en minutos. */
export type AvailableSlot = { slotId: string; fechaLocal: string; horaLocal: string; profesional: string | null }

/** Cita que agenda la IA: el cliente sale del número verificado del chat, nunca de la IA. */
export type NewBooking = { slotId: string; phone: string; name: string | null; notes: string | null }

/** Cita agendada o movida, en hora local. `porAprobar`: una persona la aprueba antes de confirmarla. */
export type BookingResult = { citaId: string; servicio: string; fechaLocal: string; horaLocal: string; profesional: string | null; porAprobar: boolean }

/** Resultado de reprogramar o cancelar: si falta poco para la cita, lo hace una persona. */
export type AgendaChange = { hecho: boolean; requierePersona: boolean; motivo: string | null; cita: BookingResult | null }

/** Franjas del día, en hora local: mañana antes de las 12:00, tarde de 12:00 a 18:00, noche desde las 18:00. */
export const DAY_PARTS = ['mañana', 'tarde', 'noche'] as const
export type DayPart = (typeof DAY_PARTS)[number]

/** Lo que pidió el cliente, en hora local: una hora («HH:MM», 24 h) o una franja. La hora manda sobre la franja. */
export type SlotPreference = { hora: string | null; franja: DayPart | null }

/**
 * Huecos libres para un servicio. `servicio` null: no hay un servicio activo con ese nombre.
 * Cada hueco es un horario distinto (varios profesionales libres a la misma hora cuentan una vez).
 * `horariosLibres`: horarios libres en todo el rango, aunque la lista traiga solo algunos.
 * `pedido`: la hora o franja que se pidió y si hay espacio en ella (null sin preferencia).
 */
export type Availability = {
  servicio: string | null
  duracionMin: number | null
  huecos: AvailableSlot[]
  horariosLibres?: number
  pedido?: (SlotPreference & { hayEspacio: boolean }) | null
}

/** Salud de una empresa cliente de BVA. Solo cifras agregadas, nunca datos operativos. */
export type ClientHealth = {
  tenant: string
  status: string
  industry: string
  plan: string | null
  subscriptionStatus: string | null
  periodEnd: string | null
  daysToRenewal: number | null
  users: number
  licenses: number
  runs: number
  errors: number
  lastRunAt: string | null
}

/**
 * Puerto de datos: el backend lo implementa con Sequelize y SIEMPRE filtrado por la empresa
 * de la ejecución. Los agentes nunca tocan la base de datos directamente.
 */
export interface AgentDataPort {
  findCustomers(query: string, limit: number): Promise<CustomerInfo[]>
  customerAppointments(customerId: string, from: Date, days: number): Promise<AppointmentInfo[]>
  searchCatalog(query: string | null, limit: number): Promise<CatalogItem[]>
  /**
   * Huecos libres de un servicio entre dos instantes, según el horario de atención, los días cerrados
   * y las citas que ocupan la agenda. Opcionalmente de un profesional (por nombre) y cerca de una hora
   * o dentro de una franja (hora local); sin preferencia, repartidos a lo largo de cada día.
   */
  availableSlots(serviceName: string, fromUtc: Date, toUtc: Date, staffName?: string | null, preference?: SlotPreference | null): Promise<Availability>
  /** Agenda en un hueco (slotId de availableSlots). Crea al cliente con ese teléfono si no existe. */
  bookAppointment(booking: NewBooking): Promise<BookingResult>
  /** Mueve una cita de esos clientes (los del contacto verificado) a otro hueco. */
  rescheduleAppointment(change: { customerIds: string[]; appointmentId: string; slotId: string }): Promise<AgendaChange>
  /** Cancela una cita de esos clientes (los del contacto verificado). */
  cancelAppointment(change: { customerIds: string[]; appointmentId: string; reason: string | null }): Promise<AgendaChange>
  salesSummary(from: Date, to: Date): Promise<SalesSummary>
  leadFunnel(from: Date, to: Date): Promise<CountSummary>
  appointmentStats(from: Date, to: Date): Promise<CountSummary>
  listStaff(): Promise<StaffInfo[]>
  createLead(lead: NewLead): Promise<{ id: string }>
  agentRunStats(from: Date, to: Date): Promise<AgentRunStats>
  appointmentsBetween(from: Date, to: Date): Promise<AppointmentDetail[]>
  staleLeads(idleSince: Date, limit: number): Promise<StaleLead[]>
  productMovement(from: Date, to: Date): Promise<ProductMovement[]>
  occupancy(from: Date, to: Date): Promise<PropertyOccupancy[]>
  dispatchesBetween(from: Date, to: Date): Promise<DispatchInfo[]>
  fleet(): Promise<FleetInfo>
  /** Cuentas abiertas vencidas o que vencen dentro de `dueWithinDays`. */
  receivables(asOf: Date, dueWithinDays: number, limit: number): Promise<ReceivableInfo[]>
  /** Saldo vencido por moneda de TODAS las cuentas abiertas a la fecha (sin el límite de la lista). */
  overdueTotals(asOf: Date): Promise<OverdueTotal[]>
  /** Tipo de cambio de referencia del dólar (BCCR). Fuente externa, sin datos de la empresa. */
  exchangeRate(): Promise<ExchangeRate>
  /** Pronóstico por lugar de Costa Rica. Fuente externa, solo recibe el nombre del lugar. */
  weather(place: string, days: number): Promise<WeatherReport>
  /** Solo para la empresa de BVA (plataforma); en cualquier otra lanza error. */
  clientsHealth(from: Date, to: Date): Promise<ClientHealth[]>
}

/** Contexto de una ejecución. La empresa sale del token, nunca de la entrada. */
export type AgentContext = {
  tenantId: string
  tenantName: string
  currency: string
  timezone: string
  now: Date
  data: AgentDataPort
  /**
   * Lo que la empresa tiene listo, lo decide el backend: `agenda` = módulo de citas y horario de
   * atención configurado. Una herramienta con `requires` no existe si falta su capacidad.
   */
  capabilities?: { agenda?: boolean }
}

/* ---------- Definición de herramientas y agentes ---------- */

export type ToolDefinition = {
  name: string
  description: string
  parameters: JsonSchema
  /**
   * `signal` se aborta cuando se acaba el tiempo de la ejecución. El motor deja de esperar
   * a la herramienta aunque no lo respete, pero conviene pasarlo a cualquier llamada de red.
   */
  execute(args: Record<string, unknown>, ctx: AgentContext, signal?: AbortSignal): Promise<unknown>
  /** Capacidad que necesita: sin ella la herramienta no se le ofrece a la IA. */
  requires?: 'agenda'
}

export type AgentInput = Record<string, unknown>
export type AgentOutput = Record<string, unknown>

export type AgentDefinition = {
  /** Código del catálogo (tabla agentes.codigo): facturas, rag, multimedia... */
  code: string
  /** Segmento de la ruta del backend: /api/agents/:slug/run */
  slug: string
  name: string
  area: string
  description: string
  /** Roles que pueden ejecutarlo con su sesión (matriz de permisos). */
  roles: readonly Role[]
  /** Ejemplo de entrada válida (documentación y pruebas). */
  inputExample: AgentInput
  /** Valida la entrada cruda; lanza AgentInputError si no sirve. `clock` sirve para fechas por defecto ("mañana"). */
  parseInput(raw: unknown, clock?: InputClock): AgentInput
  /** Resumen corto para la bitácora, sin datos personales completos. */
  summarize(input: AgentInput): string
  /** Instrucciones propias del agente (las reglas comunes se agregan solas). */
  instructions: string
  tools: ToolDefinition[]
  /**
   * Herramientas para una entrada concreta (por ejemplo, limitadas al contacto verificado).
   * El motor solo usa las que también estén en `tools` (por nombre), así nunca amplía la lista.
   */
  toolsFor?(input: AgentInput): ToolDefinition[]
  /** Esquema de la salida que debe entregar con `entregar_resultado`. */
  output: JsonSchema
  /** Devuelve el motivo si la salida necesita revisión humana, o null si queda lista. */
  review(output: AgentOutput, input: AgentInput): string | null
  maxSteps?: number
  /** Solo lo ejecuta la empresa de BVA (panel interno), nunca una empresa cliente. */
  platformOnly?: boolean
  /** Herramientas que la IA debe usar antes de entregar (no puede inventar sin consultar). */
  requiredTools?: string[]
  /**
   * Revisión en código contra lo que devolvieron las herramientas: ids que existen, montos que
   * cuadran, capacidades... Cada problema se le devuelve a la IA para que corrija.
   */
  verify?(output: AgentOutput, memory: RunMemory): string[]
  /** Ajustes deterministas finales (recalcular cifras, normalizar formatos). Corre tras verify. */
  finalize?(output: AgentOutput, memory: RunMemory): AgentOutput
}

/** Lo que pasó durante una ejecución, para que verify y finalize comparen con datos reales. */
export type RunMemory = {
  input: AgentInput
  now: Date
  /** Herramientas que tuvo la IA en esta ejecución (tras módulos, capacidades y contacto). */
  tools?: readonly string[]
  calls: Array<{ tool: string; args: Record<string, unknown>; result: unknown }>
  /** Resultados exitosos de una herramienta, en orden. */
  results<T = unknown>(tool: string): T[]
}

/** Fecha y zona de la empresa al validar la entrada. */
export type InputClock = { now: Date; timezone: string }
