import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/**
 * Horario de atención en hora LOCAL de la empresa (tenant.timezone). Sin profesional es el de la
 * empresa; con profesional reemplaza al de la empresa para esa persona. Un día puede tener varias
 * franjas (por ejemplo, 08:00–12:00 y 13:00–17:00). Un día sin franjas está cerrado.
 */
export class BusinessHours extends Model<InferAttributes<BusinessHours>, InferCreationAttributes<BusinessHours>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare staffId: CreationOptional<Id | null>
  /** 0 = domingo … 6 = sábado. */
  declare weekday: number
  /** «HH:MM», hora local. */
  declare opensAt: string
  /** «HH:MM», hora local; puede ser «24:00» (hasta la medianoche). */
  declare closesAt: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/**
 * Día o días cerrados (feriados, vacaciones, inventario): de `fromDate` a `toDate`, ambos incluidos,
 * en fechas locales. Sin profesional cierra toda la empresa.
 */
export class BusinessClosure extends Model<InferAttributes<BusinessClosure>, InferCreationAttributes<BusinessClosure>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare staffId: CreationOptional<Id | null>
  /** AAAA-MM-DD */
  declare fromDate: string
  /** AAAA-MM-DD */
  declare toDate: string
  declare reason: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initAgenda(sequelize: Sequelize): void {
  BusinessHours.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      staffId: foreignKey(true),
      weekday: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, validate: { min: 0, max: 6 } },
      opensAt: { type: DataTypes.STRING(5), allowNull: false },
      closesAt: { type: DataTypes.STRING(5), allowNull: false },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'business_hours', indexes: [{ fields: ['tenant_id', 'staff_id', 'weekday'], name: 'ix_hours_tenant_staff_day' }] },
  )
  BusinessClosure.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      staffId: foreignKey(true),
      fromDate: { type: DataTypes.DATEONLY, allowNull: false },
      toDate: { type: DataTypes.DATEONLY, allowNull: false },
      reason: { type: DataTypes.STRING(120), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'business_closures', indexes: [{ fields: ['tenant_id', 'to_date'], name: 'ix_closures_tenant_to' }] },
  )
}
