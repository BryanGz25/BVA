import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

/** Habitación, cabina, villa o tour que se reserva. */
export class Property extends Model<InferAttributes<Property>, InferCreationAttributes<Property>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare name: string
  declare type: CreationOptional<'room' | 'cabin' | 'villa' | 'apartment' | 'tour' | 'other'>
  declare capacity: number
  /** Precio por noche. */
  declare basePrice: string
  declare currency: CreationOptional<string>
  declare address: CreationOptional<string | null>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/**
 * Reserva. Para evitar dobles reservas, la API verifica el traslape dentro de una transacción
 * con bloqueo de filas (`lock: transaction.LOCK.UPDATE`) sobre el índice de disponibilidad.
 */
export class Booking extends Model<InferAttributes<Booking>, InferCreationAttributes<Booking>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare propertyId: Id
  declare customerId: Id
  declare checkIn: string
  declare checkOut: string
  declare guests: CreationOptional<number>
  declare status: CreationOptional<'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled'>
  declare channel: CreationOptional<'direct' | 'web' | 'whatsapp' | 'booking' | 'airbnb' | 'other'>
  declare totalAmount: string
  declare currency: CreationOptional<string>
  declare notes: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare assignedTo: CreationOptional<Id | null>
}

export function initTourism(sequelize: Sequelize): void {
  Property.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      name: { type: DataTypes.STRING(150), allowNull: false },
      type: {
        type: DataTypes.ENUM('room', 'cabin', 'villa', 'apartment', 'tour', 'other'),
        allowNull: false,
        defaultValue: 'room',
      },
      capacity: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, validate: { min: 1 } },
      basePrice: money(),
      currency: CURRENCY,
      address: { type: DataTypes.STRING(255), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'properties', indexes: [{ fields: ['tenant_id', 'is_active'] }] },
  )

  Booking.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      assignedTo: foreignKey(true),
      propertyId: foreignKey(),
      customerId: foreignKey(),
      checkIn: { type: DataTypes.DATEONLY, allowNull: false },
      checkOut: { type: DataTypes.DATEONLY, allowNull: false },
      guests: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 1, validate: { min: 1 } },
      status: {
        type: DataTypes.ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending',
      },
      channel: {
        type: DataTypes.ENUM('direct', 'web', 'whatsapp', 'booking', 'airbnb', 'other'),
        allowNull: false,
        defaultValue: 'direct',
      },
      totalAmount: money(),
      currency: CURRENCY,
      notes: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'bookings',
      // tenant_id va siempre primero; después la igualdad y al final el rango u orden.
      indexes: [
        // Consulta de disponibilidad.
        { fields: ['tenant_id', 'property_id', 'check_in', 'check_out'] },
        // Llegadas de hoy y próximas.
        { fields: ['tenant_id', 'status', 'check_in'] },
        { fields: ['tenant_id', 'customer_id', 'check_in'] },
        // Reportes de ventas por fecha.
        { fields: ['tenant_id', 'created_at'] },
      ],
      validate: {
        dateOrder(this: Booking) {
          if (this.checkOut <= this.checkIn) throw new Error('La salida debe ser posterior a la llegada')
        },
      },
    },
  )
}
