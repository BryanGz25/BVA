import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Borradores y calendario de redes sociales ───────────── */

export const SOCIAL_NETWORKS = ['facebook', 'instagram', 'tiktok', 'linkedin'] as const
export const SOCIAL_STATUSES = ['draft', 'in_review', 'approved', 'rejected'] as const

/**
 * Publicación preparada en BVA. No se publica sola en ninguna red: el calendario son las
 * aprobadas con fecha (`scheduledFor`).
 */
export class SocialPost extends Model<InferAttributes<SocialPost>, InferCreationAttributes<SocialPost>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare createdBy: Id
  declare network: (typeof SOCIAL_NETWORKS)[number]
  declare title: string
  declare body: string
  declare mediaUrl: CreationOptional<string | null>
  declare status: CreationOptional<(typeof SOCIAL_STATUSES)[number]>
  declare scheduledFor: CreationOptional<Date | null>
  declare approvedBy: CreationOptional<Id | null>
  declare approvedAt: CreationOptional<Date | null>
  declare reviewNote: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initSocial(sequelize: Sequelize): void {
  SocialPost.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      createdBy: foreignKey(),
      network: { type: DataTypes.ENUM(...SOCIAL_NETWORKS), allowNull: false },
      title: { type: DataTypes.STRING(120), allowNull: false },
      body: { type: DataTypes.STRING(3000), allowNull: false },
      mediaUrl: { type: DataTypes.STRING(500), allowNull: true },
      status: { type: DataTypes.ENUM(...SOCIAL_STATUSES), allowNull: false, defaultValue: 'draft' },
      scheduledFor: { type: DataTypes.DATE(3), allowNull: true },
      approvedBy: foreignKey(true),
      approvedAt: { type: DataTypes.DATE(3), allowNull: true },
      reviewNote: { type: DataTypes.STRING(500), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'social_posts',
      indexes: [
        { fields: ['tenant_id', 'status', 'scheduled_for'], name: 'ix_social_calendar' },
        { fields: ['tenant_id', 'created_by'], name: 'ix_social_author' },
      ],
    },
  )
}
