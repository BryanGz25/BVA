import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

/* ───────────── Pagos de las suscripciones ───────────── */

export const PAYMENT_METHODS = ['sinpe', 'card', 'transfer', 'cash', 'other', 'paypal'] as const
/**
 * Cómo se le puede pagar a BVA hoy: SINPE Móvil, transferencia bancaria o PayPal. Los demás valores
 * quedan en la columna solo para leer pagos viejos; un pago nuevo no los acepta. El pago con PayPal
 * desde el panel se registra solo; BVA puede anotar a mano uno recibido por fuera.
 */
export const ACCEPTED_PAYMENT_METHODS = ['sinpe', 'transfer', 'paypal'] as const
export const PAYMENT_STATUSES = ['pending', 'paid', 'rejected'] as const

/**
 * Pago de una suscripción: lo registra BVA a mano (SINPE o transferencia) o llega solo al pagar con
 * PayPal desde el panel (`recordedBy` null y la referencia es la captura de PayPal). Nunca guarda
 * datos de tarjeta: solo la referencia del comprobante.
 */
export class SubscriptionPayment extends Model<InferAttributes<SubscriptionPayment>, InferCreationAttributes<SubscriptionPayment>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare subscriptionId: Id
  declare amount: string
  declare currency: CreationOptional<string>
  declare method: (typeof PAYMENT_METHODS)[number]
  declare status: CreationOptional<(typeof PAYMENT_STATUSES)[number]>
  declare paidOn: string
  /** Número de comprobante. Único por suscripción: el mismo comprobante no se registra dos veces. */
  declare reference: CreationOptional<string | null>
  /** Super administrador que lo registró; null en datos de ejemplo. */
  declare recordedBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initBilling(sequelize: Sequelize): void {
  SubscriptionPayment.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      subscriptionId: foreignKey(),
      amount: money(),
      currency: CURRENCY,
      method: { type: DataTypes.ENUM(...PAYMENT_METHODS), allowNull: false },
      status: { type: DataTypes.ENUM(...PAYMENT_STATUSES), allowNull: false, defaultValue: 'paid' },
      paidOn: { type: DataTypes.DATEONLY, allowNull: false },
      reference: { type: DataTypes.STRING(100), allowNull: true },
      recordedBy: foreignKey(true),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'subscription_payments',
      indexes: [
        { unique: true, fields: ['subscription_id', 'reference'], name: 'uq_payment_reference' },
        { fields: ['tenant_id', 'paid_on'], name: 'ix_payment_tenant' },
        { fields: ['status', 'paid_on'], name: 'ix_payment_status' },
      ],
    },
  )
}
