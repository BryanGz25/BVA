import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Visitas a las páginas públicas ───────────── */

/**
 * Visitas por día y página, ya sumadas. No guarda IP, cookie ni nada que identifique a la persona:
 * solo cuántas veces se abrió cada página. `site` es «bva» (la web de BVA) o el slug de la empresa.
 */
export class PageVisit extends Model<InferAttributes<PageVisit>, InferCreationAttributes<PageVisit>> {
  declare id: CreationOptional<Id>
  declare day: string
  declare site: string
  declare tenantId: CreationOptional<Id | null>
  declare path: string
  declare views: CreationOptional<number>
}

/* ───────────── Correos que BVA envía a sus clientes ───────────── */

export const BROADCAST_PURPOSES = ['service', 'marketing'] as const
export const BROADCAST_STATUSES = ['sending', 'sent', 'failed'] as const

/** Un envío masivo desde el panel: a quién se mandó (filtros), qué se dijo y cómo terminó. */
export class EmailBroadcast extends Model<InferAttributes<EmailBroadcast>, InferCreationAttributes<EmailBroadcast>> {
  declare id: CreationOptional<Id>
  declare subject: string
  declare body: string
  declare purpose: (typeof BROADCAST_PURPOSES)[number]
  declare filters: Record<string, unknown>
  declare recipients: number
  declare sent: CreationOptional<number>
  declare failed: CreationOptional<number>
  declare status: CreationOptional<(typeof BROADCAST_STATUSES)[number]>
  declare createdBy: Id
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initAnalytics(sequelize: Sequelize): void {
  PageVisit.init(
    {
      id: primaryKey,
      day: { type: DataTypes.DATEONLY, allowNull: false },
      site: { type: DataTypes.STRING(80), allowNull: false },
      tenantId: foreignKey(true),
      path: { type: DataTypes.STRING(120), allowNull: false },
      views: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    },
    {
      sequelize,
      underscored: true,
      tableName: 'page_visits',
      timestamps: false,
      indexes: [
        { name: 'ux_page_visits_day_site_path', unique: true, fields: ['day', 'site', 'path'] },
        { name: 'ix_page_visits_tenant_day', fields: ['tenant_id', 'day'] },
      ],
    },
  )

  EmailBroadcast.init(
    {
      id: primaryKey,
      subject: { type: DataTypes.STRING(150), allowNull: false },
      body: { type: DataTypes.TEXT, allowNull: false },
      purpose: { type: DataTypes.ENUM(...BROADCAST_PURPOSES), allowNull: false },
      filters: { type: DataTypes.JSON, allowNull: false },
      recipients: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      sent: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      failed: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      status: { type: DataTypes.ENUM(...BROADCAST_STATUSES), allowNull: false, defaultValue: 'sending' },
      createdBy: foreignKey(),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'email_broadcasts', indexes: [{ name: 'ix_email_broadcasts_created', fields: ['created_at'] }] },
  )
}
