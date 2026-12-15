import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Bandeja de WhatsApp (WAHA) ───────────── */

export const WAHA_MESSAGE_STATUSES = ['pending', 'processing', 'sent', 'review', 'failed', 'disabled', 'uncertain'] as const
export type WahaMessageStatus = (typeof WAHA_MESSAGE_STATUSES)[number]

/** Quién escribió: el cliente, el bot, una persona desde el panel o alguien desde el teléfono. */
export const WAHA_SENDERS = ['customer', 'bot', 'person', 'phone'] as const
export type WahaSenderKind = (typeof WAHA_SENDERS)[number]

/** Estados en que el bot no respondió: el mensaje espera a una persona hasta que lo marque atendido. */
export const WAHA_UNANSWERED: readonly WahaMessageStatus[] = ['pending', 'review', 'failed', 'disabled', 'uncertain']

/**
 * Mensaje entrante de WhatsApp ya verificado por la firma de WAHA. El índice único
 * (empresa, sesión, mensaje) hace que un reintento de WAHA no se guarde ni se responda dos veces.
 * Trae datos personales (número y texto): se borra a los 90 días (services/maintenance.ts).
 *
 * «Atendido» va aparte del estado del bot (handledAt y handledBy): así se conserva qué hizo el bot
 * y la persona que respondió desde su WhatsApp deja constancia de que ya lo resolvió.
 */
export class WahaMessage extends Model<InferAttributes<WahaMessage>, InferCreationAttributes<WahaMessage>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare session: string
  declare messageId: string
  declare chatId: string
  declare text: string
  /** `in`: lo escribió el cliente; `out`: salió del número de la empresa. */
  declare direction: CreationOptional<'in' | 'out'>
  declare sender: CreationOptional<WahaSenderKind>
  declare contactName: CreationOptional<string | null>
  /** Persona del panel que envió el mensaje (solo `person`). */
  declare sentBy: CreationOptional<Id | null>
  declare status: CreationOptional<WahaMessageStatus>
  /** Lo que entendió la IA de un mensaje del cliente (para el panel): intención, motivo y sugerencia. */
  declare intent: CreationOptional<string | null>
  declare botNote: CreationOptional<string | null>
  declare suggestedReply: CreationOptional<string | null>
  declare handledAt: CreationOptional<Date | null>
  declare handledBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Función del bot de una empresa: atención al cliente u orientación comercial y cotizaciones. */
export const WAHA_PURPOSES = ['support', 'sales'] as const
export type WahaPurpose = (typeof WAHA_PURPOSES)[number]
/** Precio propuesto del servicio de WhatsApp por empresa, en colones por mes y sin IVA. */
export const WHATSAPP_MONTHLY_NET = 9_900

/**
 * Servicio de WhatsApp de una empresa: BVA lo activa (`enabled`) y la empresa vincula su número
 * con el QR. Cada empresa tiene una sola sesión de WAHA y cada sesión pertenece a una sola empresa:
 * es lo que decide de quién es un mensaje que llega firmado por WAHA.
 */
export class WahaSession extends Model<InferAttributes<WahaSession>, InferCreationAttributes<WahaSession>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare session: string
  declare enabled: CreationOptional<boolean>
  declare purpose: CreationOptional<WahaPurpose>
  /** Mensualidad acordada con la empresa (sin IVA). Se cobra aparte de los agentes. */
  declare monthlyPrice: CreationOptional<string>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/**
 * Ajustes de un chat: si el bot está en pausa (una persona tomó la conversación). Sin fila, el
 * bot responde. Se borra con los mensajes viejos (el chat es un número de teléfono).
 */
export class WahaChat extends Model<InferAttributes<WahaChat>, InferCreationAttributes<WahaChat>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare chatId: string
  declare botPaused: CreationOptional<boolean>
  /** Persona que pausó el bot; null = lo pausó la IA al pasar el chat a una persona (esa pausa vence). */
  declare pausedBy: CreationOptional<Id | null>
  /** Cuándo empezó la pausa. Null en filas viejas: cuenta updatedAt. */
  declare pausedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export class WahaRule extends Model<InferAttributes<WahaRule>, InferCreationAttributes<WahaRule>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare contains: string
  declare reply: string
}

export function initWaha(sequelize: Sequelize): void {
  WahaChat.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      chatId: { type: DataTypes.STRING(80), allowNull: false },
      botPaused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      pausedBy: foreignKey(true),
      pausedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'waha_chats', indexes: [{ unique: true, fields: ['tenant_id', 'chat_id'], name: 'uq_waha_chat' }] },
  )
  WahaSession.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      session: { type: DataTypes.STRING(64).BINARY, allowNull: false },
      enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      purpose: { type: DataTypes.ENUM(...WAHA_PURPOSES), allowNull: false, defaultValue: 'support' },
      monthlyPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: WHATSAPP_MONTHLY_NET.toFixed(2) },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'waha_sessions',
      indexes: [
        { unique: true, fields: ['tenant_id'], name: 'uq_waha_session_tenant' },
        { unique: true, fields: ['session'], name: 'uq_waha_session_name' },
      ],
    },
  )
  WahaRule.init({
    id: primaryKey,
    tenantId: foreignKey(),
    contains: { type: DataTypes.STRING(200), allowNull: false },
    reply: { type: DataTypes.STRING(1200), allowNull: false },
  }, { sequelize, tableName: 'waha_rules', underscored: true, indexes: [{ fields: ['tenant_id'] }] })
  WahaMessage.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      // BINARY: los identificadores distinguen mayúsculas (la intercalación por defecto no).
      session: { type: DataTypes.STRING(64).BINARY, allowNull: false },
      messageId: { type: DataTypes.STRING(191).BINARY, allowNull: false },
      chatId: { type: DataTypes.STRING(80), allowNull: false },
      text: { type: DataTypes.TEXT, allowNull: false },
      direction: { type: DataTypes.ENUM('in', 'out'), allowNull: false, defaultValue: 'in' },
      sender: { type: DataTypes.ENUM(...WAHA_SENDERS), allowNull: false, defaultValue: 'customer' },
      contactName: { type: DataTypes.STRING(80), allowNull: true },
      sentBy: foreignKey(true),
      status: { type: DataTypes.ENUM(...WAHA_MESSAGE_STATUSES), allowNull: false, defaultValue: 'pending' },
      intent: { type: DataTypes.STRING(20), allowNull: true },
      botNote: { type: DataTypes.STRING(300), allowNull: true },
      suggestedReply: { type: DataTypes.TEXT, allowNull: true },
      handledAt: { type: DataTypes.DATE(3), allowNull: true },
      handledBy: foreignKey(true),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'waha_messages',
      indexes: [
        { unique: true, fields: ['tenant_id', 'session', 'message_id'], name: 'uq_waha_message' },
        { fields: ['tenant_id', 'status', 'updated_at'], name: 'ix_waha_tenant_status' },
        { fields: ['created_at'], name: 'ix_waha_created' },
        { fields: ['tenant_id', 'handled_at'], name: 'ix_waha_tenant_handled' },
        { fields: ['tenant_id', 'chat_id', 'id'], name: 'ix_waha_chat' },
        { fields: ['tenant_id', 'created_at'], name: 'ix_waha_tenant_created' },
      ],
    },
  )
}
