import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

export const VEHICLE_STATUSES = ['available', 'in_route', 'maintenance', 'inactive'] as const
export const DRIVER_STATUSES = ['available', 'on_duty', 'off', 'inactive'] as const
export const DISPATCH_STATUSES = ['pending', 'assigned', 'in_route', 'delivered', 'failed', 'cancelled'] as const

/** Camión o vehículo de reparto. */
export class Vehicle extends Model<InferAttributes<Vehicle>, InferCreationAttributes<Vehicle>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** Placa: CL-123456, C-123456... */
  declare plate: string
  declare name: string
  declare capacityKg: CreationOptional<number | null>
  declare status: CreationOptional<(typeof VEHICLE_STATUSES)[number]>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Conductor. Puede o no tener usuario en el sistema. */
export class Driver extends Model<InferAttributes<Driver>, InferCreationAttributes<Driver>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare userId: CreationOptional<Id | null>
  declare fullName: string
  declare phone: CreationOptional<string | null>
  /** AAAA-MM-DD */
  declare licenseExpiresAt: CreationOptional<string | null>
  declare status: CreationOptional<(typeof DRIVER_STATUSES)[number]>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Despacho (orden de entrega). Fechas en UTC. */
export class Dispatch extends Model<InferAttributes<Dispatch>, InferCreationAttributes<Dispatch>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare customerId: CreationOptional<Id | null>
  declare orderId: CreationOptional<Id | null>
  declare assignedTo: CreationOptional<Id | null>
  declare reference: string
  declare destination: string
  declare zone: CreationOptional<string | null>
  /** Inicio de la ventana de entrega. */
  declare scheduledFor: Date
  declare windowEnd: CreationOptional<Date | null>
  declare weightKg: CreationOptional<number | null>
  declare status: CreationOptional<(typeof DISPATCH_STATUSES)[number]>
  declare vehicleId: CreationOptional<Id | null>
  declare driverId: CreationOptional<Id | null>
  declare notes: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export const STOP_STATUSES = ['pending', 'delivered', 'failed'] as const

export class DispatchStop extends Model<InferAttributes<DispatchStop>, InferCreationAttributes<DispatchStop>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare dispatchId: Id
  declare orderId: CreationOptional<Id | null>
  declare address: CreationOptional<string | null>
  declare position: number
  declare status: CreationOptional<(typeof STOP_STATUSES)[number]>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initLogistics(sequelize: Sequelize): void {
  DispatchStop.init({
    id: primaryKey, tenantId: foreignKey(), dispatchId: foreignKey(), orderId: foreignKey(true),
    address: { type: DataTypes.STRING(255), allowNull: true },
    position: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: { type: DataTypes.ENUM(...STOP_STATUSES), allowNull: false, defaultValue: 'pending' },
    createdAt: DataTypes.DATE(3), updatedAt: DataTypes.DATE(3),
  }, { sequelize, underscored: true, tableName: 'dispatch_stops', indexes: [{ fields: ['tenant_id', 'dispatch_id', 'position'] }] })
  Vehicle.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      plate: { type: DataTypes.STRING(12), allowNull: false },
      name: { type: DataTypes.STRING(80), allowNull: false },
      capacityKg: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, validate: { min: 1 } },
      status: { type: DataTypes.ENUM(...VEHICLE_STATUSES), allowNull: false, defaultValue: 'available' },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'vehicles', indexes: [{ unique: true, fields: ['tenant_id', 'plate'] }] },
  )

  Driver.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      userId: foreignKey(true),
      fullName: { type: DataTypes.STRING(150), allowNull: false },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      licenseExpiresAt: { type: DataTypes.DATEONLY, allowNull: true },
      status: { type: DataTypes.ENUM(...DRIVER_STATUSES), allowNull: false, defaultValue: 'available' },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'drivers', indexes: [{ fields: ['tenant_id', 'status'] }] },
  )

  Dispatch.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      customerId: foreignKey(true),
      orderId: foreignKey(true),
      assignedTo: foreignKey(true),
      reference: { type: DataTypes.STRING(40), allowNull: false },
      destination: { type: DataTypes.STRING(255), allowNull: false },
      zone: { type: DataTypes.STRING(80), allowNull: true },
      scheduledFor: { type: DataTypes.DATE(3), allowNull: false },
      windowEnd: { type: DataTypes.DATE(3), allowNull: true },
      weightKg: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      status: { type: DataTypes.ENUM(...DISPATCH_STATUSES), allowNull: false, defaultValue: 'pending' },
      vehicleId: foreignKey(true),
      driverId: foreignKey(true),
      notes: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'dispatches',
      indexes: [
        { unique: true, fields: ['tenant_id', 'reference'] },
        { name: 'ix_dispatch_assignee', fields: ['tenant_id', 'assigned_to'] },
        { fields: ['tenant_id', 'scheduled_for'] },
        { fields: ['tenant_id', 'vehicle_id', 'scheduled_for'] },
      ],
      validate: {
        windowOrder(this: Dispatch) {
          if (this.windowEnd && this.windowEnd <= this.scheduledFor) throw new Error('La ventana de entrega debe terminar después de empezar')
        },
      },
    },
  )
}
