import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Gobernanza de datos: baja y eliminación ───────────── */

export const DELETION_STATUSES = ['pending', 'completed', 'rejected'] as const

/**
 * Solicitud de un usuario de empresa para dar de baja su cuenta y eliminar sus datos (Ley 8968).
 * La crea el propio usuario confirmando su contraseña; el super administrador la resuelve.
 * Al completarla, la cuenta se anonimiza (no se borra la fila, para no romper la bitácora).
 */
export class DeletionRequest extends Model<InferAttributes<DeletionRequest>, InferCreationAttributes<DeletionRequest>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare userId: Id
  declare reason: CreationOptional<string | null>
  declare status: CreationOptional<(typeof DELETION_STATUSES)[number]>
  declare resolvedBy: CreationOptional<Id | null>
  declare resolvedAt: CreationOptional<Date | null>
  /**
   * Igual a `userId` mientras la solicitud está pendiente y null al resolverla. Su índice único
   * garantiza una sola solicitud pendiente por usuario, aun con dos envíos simultáneos.
   */
  declare pendingUserId: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initGovernance(sequelize: Sequelize): void {
  DeletionRequest.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      userId: foreignKey(),
      reason: { type: DataTypes.STRING(500), allowNull: true },
      status: { type: DataTypes.ENUM(...DELETION_STATUSES), allowNull: false, defaultValue: 'pending' },
      resolvedBy: foreignKey(true),
      resolvedAt: { type: DataTypes.DATE(3), allowNull: true },
      pendingUserId: foreignKey(true),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'deletion_requests',
      indexes: [
        { fields: ['tenant_id', 'status'], name: 'ix_deletion_tenant_status' },
        { unique: true, fields: ['pending_user_id'], name: 'uq_deletion_pending_user' },
      ],
    },
  )
}
