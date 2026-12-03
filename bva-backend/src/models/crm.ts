import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, money, primaryKey, type Id } from './shared.js'

/** Cliente de un tenant. */
export class Customer extends Model<InferAttributes<Customer>, InferCreationAttributes<Customer>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare createdBy: CreationOptional<Id | null>
  declare fullName: string
  declare email: CreationOptional<string | null>
  /** Formato E.164: +50688888888 */
  declare phone: CreationOptional<string | null>
  declare source: CreationOptional<'web' | 'whatsapp' | 'referral' | 'walk_in' | 'other'>
  declare notes: CreationOptional<string | null>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Prospecto del embudo de ventas. */
export class Lead extends Model<InferAttributes<Lead>, InferCreationAttributes<Lead>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** Se llena cuando el prospecto se convierte en cliente. */
  declare customerId: CreationOptional<Id | null>
  /** Usuario responsable. */
  declare assignedTo: CreationOptional<Id | null>
  declare fullName: string
  declare email: CreationOptional<string | null>
  declare phone: CreationOptional<string | null>
  declare source: CreationOptional<'web' | 'whatsapp' | 'facebook' | 'instagram' | 'referral' | 'other'>
  declare status: CreationOptional<'new' | 'contacted' | 'qualified' | 'won' | 'lost'>
  declare estimatedValue: CreationOptional<string | null>
  declare notes: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initCrm(sequelize: Sequelize): void {
  Customer.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      createdBy: foreignKey(true),
      fullName: { type: DataTypes.STRING(150), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: true },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      source: { type: DataTypes.ENUM('web', 'whatsapp', 'referral', 'walk_in', 'other'), allowNull: false, defaultValue: 'other' },
      notes: { type: DataTypes.TEXT, allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'customers',
      indexes: [
        { fields: ['tenant_id', 'email'] },
        // Búsqueda al llegar un WhatsApp.
        { fields: ['tenant_id', 'phone'] },
        { fields: ['tenant_id', 'created_at'] },
        // El mismo que crea la migración 2026-12-02-01: así también existe en una base nueva.
        { name: 'ix_customers_creator', fields: ['tenant_id', 'created_by'] },
      ],
    },
  )

  Lead.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      customerId: foreignKey(true),
      assignedTo: foreignKey(true),
      fullName: { type: DataTypes.STRING(150), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: true },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      source: {
        type: DataTypes.ENUM('web', 'whatsapp', 'facebook', 'instagram', 'referral', 'other'),
        allowNull: false,
        defaultValue: 'web',
      },
      status: { type: DataTypes.ENUM('new', 'contacted', 'qualified', 'won', 'lost'), allowNull: false, defaultValue: 'new' },
      estimatedValue: money(true),
      notes: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'leads',
      indexes: [
        // Tablero: prospectos por columna.
        { fields: ['tenant_id', 'status', 'created_at'] },
        { fields: ['tenant_id', 'assigned_to', 'status'] },
        { fields: ['tenant_id', 'customer_id'] },
      ],
    },
  )
}
