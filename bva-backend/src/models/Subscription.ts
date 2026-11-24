import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

/** Suscripción de un tenant a un plan de BVA. */
export class Subscription extends Model<InferAttributes<Subscription>, InferCreationAttributes<Subscription>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare plan: 'starter' | 'growth' | 'pro'
  declare status: CreationOptional<'trialing' | 'active' | 'past_due' | 'cancelled'>
  declare billingCycle: CreationOptional<'monthly' | 'yearly'>
  declare price: string
  declare currency: CreationOptional<string>
  declare currentPeriodStart: string
  declare currentPeriodEnd: string
  declare cancelledAt: CreationOptional<Date | null>
  /** Id en la pasarela de pago (nunca datos de tarjeta). */
  declare providerRef: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initSubscription(sequelize: Sequelize): void {
  Subscription.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      plan: { type: DataTypes.ENUM('starter', 'growth', 'pro'), allowNull: false },
      status: { type: DataTypes.ENUM('trialing', 'active', 'past_due', 'cancelled'), allowNull: false, defaultValue: 'trialing' },
      billingCycle: { type: DataTypes.ENUM('monthly', 'yearly'), allowNull: false, defaultValue: 'monthly' },
      price: money(),
      currency: CURRENCY,
      currentPeriodStart: { type: DataTypes.DATEONLY, allowNull: false },
      currentPeriodEnd: { type: DataTypes.DATEONLY, allowNull: false },
      cancelledAt: { type: DataTypes.DATE(3), allowNull: true },
      providerRef: { type: DataTypes.STRING(100), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'subscriptions',
      indexes: [
        { fields: ['tenant_id', 'status', 'current_period_end'] },
        // Proceso de cobros: qué vence hoy.
        { fields: ['status', 'current_period_end'] },
      ],
      validate: {
        periodOrder(this: Subscription) {
          if (this.currentPeriodEnd <= this.currentPeriodStart) {
            throw new Error('El fin del periodo debe ser posterior al inicio')
          }
        },
      },
    },
  )
}
