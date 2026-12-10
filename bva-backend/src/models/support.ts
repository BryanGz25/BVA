import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Tickets de soporte: lo que las empresas le piden a BVA ───────────── */

export const TICKET_CATEGORIES = ['technical', 'billing', 'account', 'feature', 'other'] as const
export const TICKET_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const
/** open: le toca a BVA · pending: esperando a la empresa · resolved: resuelto (se reabre si responden) · closed: cerrado. */
export const TICKET_STATUSES = ['open', 'pending', 'resolved', 'closed'] as const
export const MESSAGE_AUTHORS = ['user', 'admin'] as const

export type TicketCategory = (typeof TICKET_CATEGORIES)[number]
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export class SupportTicket extends Model<InferAttributes<SupportTicket>, InferCreationAttributes<SupportTicket>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** Usuario de la empresa que lo abrió. */
  declare createdBy: Id
  declare subject: string
  declare category: TicketCategory
  declare priority: CreationOptional<TicketPriority>
  declare status: CreationOptional<TicketStatus>
  /** Persona del equipo de BVA a cargo (null: sin asignar). */
  declare assignedTo: CreationOptional<Id | null>
  declare lastMessageAt: Date
  /** Última vez que la empresa escribió: desde ahí corre el plazo de respuesta. */
  declare awaitingSince: CreationOptional<Date | null>
  declare firstResponseAt: CreationOptional<Date | null>
  declare resolvedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Un mensaje del hilo. Los internos son notas del equipo de BVA: la empresa nunca los ve. */
export class SupportMessage extends Model<InferAttributes<SupportMessage>, InferCreationAttributes<SupportMessage>> {
  declare id: CreationOptional<Id>
  declare ticketId: Id
  declare authorType: (typeof MESSAGE_AUTHORS)[number]
  declare authorId: Id
  declare body: string
  declare internal: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
}

/* ───────────── Configuración de la plataforma editable desde el panel ───────────── */

export const SETTING_KEYS = ['pricing', 'support', 'decor'] as const
export type SettingKey = (typeof SETTING_KEYS)[number]

/** Un grupo de ajustes por fila. Lo que no está guardado usa los valores por defecto del código. */
export class PlatformSetting extends Model<InferAttributes<PlatformSetting>, InferCreationAttributes<PlatformSetting>> {
  declare key: SettingKey
  declare value: Record<string, unknown>
  declare updatedBy: CreationOptional<Id | null>
  declare updatedAt: CreationOptional<Date>
}

export function initSupport(sequelize: Sequelize): void {
  SupportTicket.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      createdBy: foreignKey(),
      subject: { type: DataTypes.STRING(160), allowNull: false },
      category: { type: DataTypes.ENUM(...TICKET_CATEGORIES), allowNull: false },
      priority: { type: DataTypes.ENUM(...TICKET_PRIORITIES), allowNull: false, defaultValue: 'normal' },
      status: { type: DataTypes.ENUM(...TICKET_STATUSES), allowNull: false, defaultValue: 'open' },
      assignedTo: foreignKey(true),
      lastMessageAt: { type: DataTypes.DATE(3), allowNull: false },
      awaitingSince: { type: DataTypes.DATE(3), allowNull: true },
      firstResponseAt: { type: DataTypes.DATE(3), allowNull: true },
      resolvedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'support_tickets',
      indexes: [
        { name: 'ix_support_tickets_status_last', fields: ['status', 'last_message_at'] },
        { name: 'ix_support_tickets_tenant', fields: ['tenant_id', 'created_at'] },
        { name: 'ix_support_tickets_assignee', fields: ['assigned_to', 'status'] },
      ],
    },
  )

  SupportMessage.init(
    {
      id: primaryKey,
      ticketId: foreignKey(),
      authorType: { type: DataTypes.ENUM(...MESSAGE_AUTHORS), allowNull: false },
      authorId: foreignKey(),
      body: { type: DataTypes.TEXT, allowNull: false, validate: { len: [1, 5000] } },
      internal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'support_messages', updatedAt: false, indexes: [{ name: 'ix_support_messages_ticket', fields: ['ticket_id', 'id'] }] },
  )

  PlatformSetting.init(
    {
      key: { type: DataTypes.STRING(40), primaryKey: true, validate: { isIn: [[...SETTING_KEYS]] } },
      value: { type: DataTypes.JSON, allowNull: false },
      updatedBy: foreignKey(true),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'platform_settings', createdAt: false },
  )
}
