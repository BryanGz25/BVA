import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Bandeja de WhatsApp (WAHA) ───────────── */

export const WAHA_MESSAGE_STATUSES = ['pending', 'processing', 'sent', 'review', 'failed', 'disabled', 'uncertain'] as const
export type WahaMessageStatus = (typeof WAHA_MESSAGE_STATUSES)[number]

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
  declare status: CreationOptional<WahaMessageStatus>
  declare handledAt: CreationOptional<Date | null>
  declare handledBy: CreationOptional<Id | null>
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
      status: { type: DataTypes.ENUM(...WAHA_MESSAGE_STATUSES), allowNull: false, defaultValue: 'pending' },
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
      ],
    },
  )
}
