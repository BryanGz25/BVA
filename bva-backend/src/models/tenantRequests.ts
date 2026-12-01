import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/*
 * Seguimiento de las solicitudes desde el panel de la empresa (RF-16).
 * Van en tablas propias, aparte de `assigned_to` y `request_notes` (que son del equipo de BVA y
 * apuntan a super administradores): así la empresa nunca ve las notas internas de BVA, y
 * `sequelize.sync()` las crea sin tener que alterar tablas existentes.
 */

/** Persona del equipo de la empresa que atiende una solicitud. Una fila por solicitud. */
export class RequestAssignment extends Model<InferAttributes<RequestAssignment>, InferCreationAttributes<RequestAssignment>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare requestId: Id
  declare userId: Id
  /** Usuario que hizo la asignación. */
  declare assignedBy: Id
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Nota interna de la empresa sobre una solicitud. Solo se agrega: no se edita ni se borra. */
export class TenantRequestNote extends Model<InferAttributes<TenantRequestNote>, InferCreationAttributes<TenantRequestNote>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare requestId: Id
  declare authorId: Id
  declare body: string
  declare createdAt: CreationOptional<Date>
}

export function initTenantRequests(sequelize: Sequelize): void {
  RequestAssignment.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      requestId: foreignKey(),
      userId: foreignKey(),
      assignedBy: foreignKey(),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'request_assignments',
      indexes: [
        { unique: true, fields: ['request_id'], name: 'uq_request_assignments_request' },
        { fields: ['tenant_id', 'user_id'] },
      ],
    },
  )

  TenantRequestNote.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      requestId: foreignKey(),
      authorId: foreignKey(),
      body: { type: DataTypes.STRING(2000), allowNull: false, validate: { len: [1, 2000] } },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'tenant_request_notes',
      updatedAt: false,
      indexes: [{ fields: ['tenant_id', 'request_id', 'created_at'] }],
    },
  )
}
