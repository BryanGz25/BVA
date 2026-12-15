import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Lo que la empresa hizo con el resultado de un agente ───────────── */

export const AGENT_ACTIONS = [
  'whatsapp', 'social_drafts', 'report_file', 'restock_file', 'supplier_invoice', 'assign_dispatches', 'lead_contacted',
  // Lo que hizo solo el agente de atención (sin persona: userId null).
  'appointment_booked', 'appointment_moved', 'appointment_cancelled', 'lead_captured',
] as const
export type AgentActionKind = (typeof AGENT_ACTIONS)[number]

/**
 * Acción real hecha a partir de una ejecución: un WhatsApp enviado, borradores creados, un reporte
 * guardado… `itemKey` identifica el elemento (el mensaje n.º 2, «todo»). La clave única impide hacer
 * dos veces lo mismo; `ref` apunta a lo creado (id del archivo, de la factura…).
 */
export class AgentRunAction extends Model<InferAttributes<AgentRunAction>, InferCreationAttributes<AgentRunAction>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare runId: Id
  /** Null cuando lo hizo el propio agente (agendar por WhatsApp, registrar un prospecto). */
  declare userId: CreationOptional<Id | null>
  declare action: AgentActionKind
  declare itemKey: string
  /** Cómo se hizo: «enviado» por el panel, «enlace» (se abrió WhatsApp), «creado». */
  declare mode: string
  declare ref: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>

  toPublic() {
    return { id: String(this.id), runId: String(this.runId), action: this.action, itemKey: this.itemKey, mode: this.mode, ref: this.ref ?? null, createdAt: this.createdAt }
  }
}

/* ───────────── Facturas de proveedores que leyó el agente de facturas ───────────── */

export const SUPPLIER_INVOICE_STATUSES = ['pending', 'approved', 'rejected'] as const

/** Factura de un proveedor de la empresa, registrada desde una ejecución del agente de facturas. */
export class SupplierInvoice extends Model<InferAttributes<SupplierInvoice>, InferCreationAttributes<SupplierInvoice>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare runId: CreationOptional<Id | null>
  declare createdBy: Id
  declare supplier: string
  declare supplierId: CreationOptional<string | null>
  declare number: CreationOptional<string | null>
  declare haciendaKey: CreationOptional<string | null>
  declare issuedOn: CreationOptional<string | null>
  declare currency: string
  declare subtotal: string
  declare tax: string
  declare total: string
  declare lines: CreationOptional<{ descripcion: string; cantidad: number; precioUnitario: number; total: number }[] | null>
  declare status: CreationOptional<(typeof SUPPLIER_INVOICE_STATUSES)[number]>
  declare reviewedBy: CreationOptional<Id | null>
  declare reviewedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toPublic() {
    return {
      id: String(this.id),
      runId: this.runId ? String(this.runId) : null,
      supplier: this.supplier,
      supplierId: this.supplierId ?? null,
      number: this.number ?? null,
      haciendaKey: this.haciendaKey ?? null,
      issuedOn: this.issuedOn ?? null,
      currency: this.currency,
      subtotal: Number(this.subtotal).toFixed(2),
      tax: Number(this.tax).toFixed(2),
      total: Number(this.total).toFixed(2),
      lines: this.lines ?? [],
      status: this.status,
      reviewedAt: this.reviewedAt ?? null,
      createdAt: this.createdAt,
    }
  }
}

/* ───────────── Trabajo automático de cada agente comprado ───────────── */

export const SCHEDULE_STATUSES = ['ok', 'revisar', 'error', 'skipped'] as const
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number]

/**
 * Cómo trabaja solo un agente en una empresa: si el horario está encendido (lo está de entrada) y si
 * puede enviar por WhatsApp sin que nadie lo apriete (apagado de entrada). `lastSlot` es el turno del
 * horario ya atendido: el reloj del servidor lo reclama antes de ejecutar, así nunca corre dos veces.
 */
export class AgentSchedule extends Model<InferAttributes<AgentSchedule>, InferCreationAttributes<AgentSchedule>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentCode: string
  declare enabled: CreationOptional<boolean>
  declare autoSend: CreationOptional<boolean>
  declare lastSlot: CreationOptional<Date | null>
  declare lastRunId: CreationOptional<Id | null>
  declare lastStatus: CreationOptional<ScheduleStatus | null>
  /** Qué hizo o por qué no trabajó (sin licencia, sin cupo, sin el módulo…). */
  declare lastNote: CreationOptional<string | null>
  declare updatedBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/* ───────────── Seguimiento de lo que el agente le escribió a un cliente ───────────── */

export const FOLLOW_UP_ENTITIES = ['appointment', 'receivable', 'lead'] as const
export type FollowUpEntity = (typeof FOLLOW_UP_ENTITIES)[number]
/** waiting: esperando respuesta o pago · won: confirmó, pagó o avanzó · lost: canceló o se perdió · expired: no respondió. */
export const FOLLOW_UP_STATUSES = ['waiting', 'won', 'lost', 'expired'] as const
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number]

/**
 * Una cita, una cuenta por cobrar o un prospecto al que el agente le escribió, y en qué terminó. Es la
 * base del resultado que se le muestra a la empresa (₡ recuperados, citas confirmadas…). Una fila por
 * cosa: si se le vuelve a escribir, suben los intentos. `baseline` es lo ya pagado de la cuenta cuando
 * se le escribió por primera vez; `value` lo que entró después (cobros) o el valor del prospecto (ventas).
 */
export class AgentFollowUp extends Model<InferAttributes<AgentFollowUp>, InferCreationAttributes<AgentFollowUp>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentCode: string
  declare entityType: FollowUpEntity
  declare entityId: Id
  declare customerName: string
  declare chatId: CreationOptional<string | null>
  declare attempts: CreationOptional<number>
  declare lastSentAt: Date
  declare baseline: CreationOptional<string | null>
  declare currency: CreationOptional<string | null>
  declare status: CreationOptional<FollowUpStatus>
  declare value: CreationOptional<string | null>
  declare valueAt: CreationOptional<Date | null>
  declare resolvedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initAgentWork(sequelize: Sequelize): void {
  AgentFollowUp.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentCode: { type: DataTypes.STRING(40), allowNull: false },
      entityType: { type: DataTypes.ENUM(...FOLLOW_UP_ENTITIES), allowNull: false },
      entityId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      customerName: { type: DataTypes.STRING(200), allowNull: false },
      chatId: { type: DataTypes.STRING(80), allowNull: true },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      lastSentAt: { type: DataTypes.DATE(3), allowNull: false },
      baseline: { type: DataTypes.DECIMAL(14, 2), allowNull: true },
      currency: { type: DataTypes.CHAR(3), allowNull: true },
      status: { type: DataTypes.ENUM(...FOLLOW_UP_STATUSES), allowNull: false, defaultValue: 'waiting' },
      value: { type: DataTypes.DECIMAL(14, 2), allowNull: true },
      valueAt: { type: DataTypes.DATE(3), allowNull: true },
      resolvedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'agent_follow_ups',
      indexes: [
        { unique: true, fields: ['tenant_id', 'agent_code', 'entity_type', 'entity_id'], name: 'ux_agent_follow_ups' },
        { fields: ['tenant_id', 'status', 'chat_id'], name: 'ix_agent_follow_ups_chat' },
        { fields: ['status', 'last_sent_at'], name: 'ix_agent_follow_ups_due' },
        { fields: ['tenant_id', 'agent_code', 'resolved_at'], name: 'ix_agent_follow_ups_month' },
      ],
    },
  )

  AgentRunAction.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      runId: foreignKey(),
      userId: foreignKey(true),
      action: { type: DataTypes.ENUM(...AGENT_ACTIONS), allowNull: false },
      itemKey: { type: DataTypes.STRING(40), allowNull: false },
      mode: { type: DataTypes.STRING(20), allowNull: false },
      ref: { type: DataTypes.STRING(60), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      updatedAt: false,
      tableName: 'agent_run_actions',
      indexes: [{ unique: true, fields: ['run_id', 'action', 'item_key'], name: 'ux_agent_run_action' }, { fields: ['tenant_id', 'run_id'], name: 'ix_agent_run_action_tenant' }, { fields: ['tenant_id', 'action', 'created_at'], name: 'ix_agent_run_action_month' }],
    },
  )

  AgentSchedule.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentCode: { type: DataTypes.STRING(40), allowNull: false },
      enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      autoSend: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      lastSlot: { type: DataTypes.DATE(3), allowNull: true },
      lastRunId: foreignKey(true),
      lastStatus: { type: DataTypes.ENUM(...SCHEDULE_STATUSES), allowNull: true },
      lastNote: { type: DataTypes.STRING(300), allowNull: true },
      updatedBy: foreignKey(true),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'agent_schedules',
      indexes: [{ unique: true, fields: ['tenant_id', 'agent_code'], name: 'ux_agent_schedules' }],
    },
  )

  SupplierInvoice.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      runId: foreignKey(true),
      createdBy: foreignKey(),
      supplier: { type: DataTypes.STRING(200), allowNull: false },
      supplierId: { type: DataTypes.STRING(40), allowNull: true },
      number: { type: DataTypes.STRING(60), allowNull: true },
      haciendaKey: { type: DataTypes.STRING(60), allowNull: true },
      issuedOn: { type: DataTypes.DATEONLY, allowNull: true },
      currency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'CRC' },
      subtotal: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
      tax: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
      total: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
      lines: { type: DataTypes.JSON, allowNull: true },
      status: { type: DataTypes.ENUM(...SUPPLIER_INVOICE_STATUSES), allowNull: false, defaultValue: 'pending' },
      reviewedBy: foreignKey(true),
      reviewedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'supplier_invoices',
      indexes: [
        { fields: ['tenant_id', 'status', 'created_at'], name: 'ix_supplier_invoices_tenant' },
        { unique: true, fields: ['tenant_id', 'hacienda_key'], name: 'ux_supplier_invoices_key' },
      ],
    },
  )
}
