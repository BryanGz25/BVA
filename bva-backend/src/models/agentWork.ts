import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Lo que la empresa hizo con el resultado de un agente ───────────── */

export const AGENT_ACTIONS = ['whatsapp', 'social_drafts', 'report_file', 'restock_file', 'supplier_invoice', 'assign_dispatches', 'lead_contacted'] as const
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
  declare userId: Id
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

export function initAgentWork(sequelize: Sequelize): void {
  AgentRunAction.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      runId: foreignKey(),
      userId: foreignKey(),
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
      indexes: [{ unique: true, fields: ['run_id', 'action', 'item_key'], name: 'ux_agent_run_action' }, { fields: ['tenant_id', 'run_id'], name: 'ix_agent_run_action_tenant' }],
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
