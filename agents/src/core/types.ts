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

/**
 * Puerto de datos: el backend lo implementa con Sequelize y SIEMPRE filtrado por la empresa
 * de la ejecución. Los agentes nunca tocan la base de datos directamente.
 */
export interface AgentDataPort {
  findCustomers(query: string, limit: number): Promise<CustomerInfo[]>
  customerAppointments(customerId: string, from: Date, days: number): Promise<AppointmentInfo[]>
  searchCatalog(query: string | null, limit: number): Promise<CatalogItem[]>
  salesSummary(from: Date, to: Date): Promise<SalesSummary>
  leadFunnel(from: Date, to: Date): Promise<CountSummary>
  appointmentStats(from: Date, to: Date): Promise<CountSummary>
  listStaff(): Promise<StaffInfo[]>
  createLead(lead: NewLead): Promise<{ id: string }>
  agentRunStats(from: Date, to: Date): Promise<AgentRunStats>
}

/** Contexto de una ejecución. La empresa sale del token, nunca de la entrada. */
export type AgentContext = {
  tenantId: string
  tenantName: string
  currency: string
  timezone: string
  now: Date
  data: AgentDataPort
}

/* ---------- Definición de herramientas y agentes ---------- */

export type ToolDefinition = {
  name: string
  description: string
  parameters: JsonSchema
  execute(args: Record<string, unknown>, ctx: AgentContext): Promise<unknown>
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
  /** Valida la entrada cruda; lanza AgentInputError si no sirve. */
  parseInput(raw: unknown): AgentInput
  /** Resumen corto para la bitácora, sin datos personales completos. */
  summarize(input: AgentInput): string
  /** Instrucciones propias del agente (las reglas comunes se agregan solas). */
  instructions: string
  tools: ToolDefinition[]
  /** Esquema de la salida que debe entregar con `entregar_resultado`. */
  output: JsonSchema
  /** Devuelve el motivo si la salida necesita revisión humana, o null si queda lista. */
  review(output: AgentOutput, input: AgentInput): string | null
  maxSteps?: number
}
