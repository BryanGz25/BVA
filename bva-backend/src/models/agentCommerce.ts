import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

/** Venta automática de agentes de IA: catálogo, compras, suscripciones, pagos, cupos y avisos de la pasarela. */

export const PRODUCT_KINDS = ['agent', 'pack', 'extra_runs'] as const
export type ProductKind = (typeof PRODUCT_KINDS)[number]
export const ORDER_STATUSES = ['pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded', 'review'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const GATEWAYS = ['onvo', 'simulated', 'paypal'] as const
export type GatewayName = (typeof GATEWAYS)[number]
export const GATEWAY_MODES = ['test', 'live'] as const
export type GatewayMode = (typeof GATEWAY_MODES)[number]
export const SUBSCRIPTION_STATES = ['active', 'grace', 'paused', 'cancelled'] as const
export type SubscriptionState = (typeof SUBSCRIPTION_STATES)[number]
export const PAUSE_REASONS = ['payment', 'refund', 'dispute', 'admin'] as const
export type PauseReason = (typeof PAUSE_REASONS)[number]
export const AGENT_PAYMENT_STATUSES = ['paid', 'failed', 'refunded', 'disputed'] as const
export const EVENT_RESULTS = ['processed', 'ignored', 'rejected'] as const

const date = (allowNull = false) => ({ type: DataTypes.DATE(3), allowNull }) as const
const timestamps = { createdAt: DataTypes.DATE(3), updatedAt: DataTypes.DATE(3) }
const counter = () => ({ type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, validate: { min: 0 } })
const code = () => ({ type: DataTypes.STRING(40), allowNull: false, validate: { is: /^[a-z0-9_]+$/ } })
const gateway = () => ({ type: DataTypes.ENUM(...GATEWAYS), allowNull: false })
const gatewayMode = () => ({ type: DataTypes.ENUM(...GATEWAY_MODES), allowNull: false })
const reference = (allowNull = true) => ({ type: DataTypes.STRING(120), allowNull })
const taxRateColumn = () => ({ type: DataTypes.DECIMAL(5, 2), allowNull: false })

/** Artículo en venta. Precio sin IVA (agente y paquete: al mes; extra: por bloque). Global, no es de un tenant. */
export class AgentProduct extends Model<InferAttributes<AgentProduct>, InferCreationAttributes<AgentProduct>> {
  declare id: CreationOptional<Id>
  declare kind: ProductKind
  declare code: string
  declare name: string
  declare price: string
  declare currency: CreationOptional<string>
  /** Agente: ejecuciones al mes. Extra: ejecuciones por bloque. Paquete: 0 (cada agente trae las suyas). */
  declare includedRuns: CreationOptional<number>
  declare agentCodes: string[]
  declare isActive: CreationOptional<boolean>
  /** Ids de precio ya creados en la pasarela, por `proveedor:modo:monto`. */
  declare providerPrices: CreationOptional<Record<string, string> | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Compra iniciada por una empresa. Los montos los calcula siempre el servidor. */
export class AgentOrder extends Model<InferAttributes<AgentOrder>, InferCreationAttributes<AgentOrder>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare userId: Id
  declare kind: ProductKind
  declare productCode: string
  declare agentCodes: string[]
  declare quantity: CreationOptional<number>
  /** Ejecuciones que suma una compra de extras (se fijan al comprar). */
  declare extraRuns: CreationOptional<number>
  declare subtotal: string
  declare taxRate: string
  declare tax: string
  declare total: string
  declare currency: CreationOptional<string>
  declare status: CreationOptional<OrderStatus>
  declare provider: GatewayName
  declare mode: GatewayMode
  /** Id de la suscripción o de la sesión de pago en la pasarela. */
  declare providerRef: CreationOptional<string | null>
  /** Id del intento de pago, si la pasarela lo informa al crear. */
  declare providerPaymentRef: CreationOptional<string | null>
  declare checkoutUrl: CreationOptional<string | null>
  /**
   * Lo que cobra la pasarela cuando no es en colones (PayPal cobra en dólares al tipo de cambio del
   * día de la compra). null = se cobra el total en colones.
   */
  declare chargeAmount: CreationOptional<string | null>
  declare chargeCurrency: CreationOptional<string | null>
  /** Solo mientras está pendiente: impide dos compras abiertas de lo mismo. */
  declare openKey: CreationOptional<string | null>
  declare termsVersion: string
  declare expiresAt: Date
  declare paidAt: CreationOptional<Date | null>
  declare reviewReason: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Cobro recurrente de una empresa por un agente o un paquete. */
export class AgentSubscription extends Model<InferAttributes<AgentSubscription>, InferCreationAttributes<AgentSubscription>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare orderId: Id
  declare kind: ProductKind
  declare productCode: string
  declare agentCodes: string[]
  declare subtotal: string
  declare taxRate: string
  declare tax: string
  declare total: string
  declare currency: CreationOptional<string>
  declare provider: GatewayName
  declare mode: GatewayMode
  declare providerRef: string
  declare status: CreationOptional<SubscriptionState>
  declare currentPeriodStart: Date
  declare currentPeriodEnd: Date
  declare graceUntil: CreationOptional<Date | null>
  declare pausedReason: CreationOptional<PauseReason | null>
  declare cancelAtPeriodEnd: CreationOptional<boolean>
  declare cancelledAt: CreationOptional<Date | null>
  /** Fecha del último aviso de la pasarela que cambió el estado: uno más viejo no lo revierte. */
  declare lastEventAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Historial de cobros. Nunca guarda datos de tarjeta. */
export class AgentPayment extends Model<InferAttributes<AgentPayment>, InferCreationAttributes<AgentPayment>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare orderId: Id
  declare subscriptionId: CreationOptional<Id | null>
  declare provider: GatewayName
  declare mode: GatewayMode
  /** Id del intento de pago (o de la factura o sesión si no viene): un cobro se registra una vez. */
  declare providerPaymentRef: string
  declare subtotal: string
  declare tax: string
  declare total: string
  declare currency: CreationOptional<string>
  declare status: (typeof AGENT_PAYMENT_STATUSES)[number]
  declare paidAt: Date
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Aviso de la pasarela ya recibido. El id único por proveedor da la idempotencia. No guarda el cuerpo. */
export class PaymentEvent extends Model<InferAttributes<PaymentEvent>, InferCreationAttributes<PaymentEvent>> {
  declare id: CreationOptional<Id>
  declare provider: GatewayName
  declare eventId: string
  declare type: string
  declare mode: string
  declare result: CreationOptional<(typeof EVENT_RESULTS)[number]>
  declare detail: CreationOptional<string | null>
  declare orderId: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
}

/** Cupo de un agente para una empresa: consumo del periodo vigente y saldo de ejecuciones extra. */
export class AgentQuota extends Model<InferAttributes<AgentQuota>, InferCreationAttributes<AgentQuota>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentCode: string
  declare periodStart: Date
  declare periodEnd: CreationOptional<Date | null>
  declare includedRuns: CreationOptional<number>
  declare usedRuns: CreationOptional<number>
  /** Compradas aparte: no vencen con el periodo. */
  declare extraRuns: CreationOptional<number>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Prueba gratuita usada: una sola por empresa (tenant_id único). */
export class AgentTrial extends Model<InferAttributes<AgentTrial>, InferCreationAttributes<AgentTrial>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentCode: string
  declare runs: number
  declare userId: Id
  declare endsAt: Date
  declare createdAt: CreationOptional<Date>
}

/** Cliente creado en la pasarela para cada empresa. */
export class PaymentCustomer extends Model<InferAttributes<PaymentCustomer>, InferCreationAttributes<PaymentCustomer>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare provider: GatewayName
  declare mode: GatewayMode
  declare providerRef: string
  declare createdAt: CreationOptional<Date>
}

export function initAgentCommerce(sequelize: Sequelize): void {
  const options = (tableName: string, extra: object = {}) => ({ sequelize, underscored: true, tableName, ...extra })

  AgentProduct.init(
    {
      id: primaryKey,
      kind: { type: DataTypes.ENUM(...PRODUCT_KINDS), allowNull: false },
      code: code(),
      name: { type: DataTypes.STRING(100), allowNull: false },
      price: money(),
      currency: CURRENCY,
      includedRuns: counter(),
      agentCodes: { type: DataTypes.JSON, allowNull: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      providerPrices: { type: DataTypes.JSON, allowNull: true },
      ...timestamps,
    },
    options('agent_products', { indexes: [{ unique: true, fields: ['kind', 'code'], name: 'uq_agent_product' }] }),
  )

  AgentOrder.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      userId: foreignKey(),
      kind: { type: DataTypes.ENUM(...PRODUCT_KINDS), allowNull: false },
      productCode: code(),
      agentCodes: { type: DataTypes.JSON, allowNull: false },
      quantity: { ...counter(), defaultValue: 1 },
      extraRuns: counter(),
      subtotal: money(),
      taxRate: taxRateColumn(),
      tax: money(),
      total: money(),
      currency: CURRENCY,
      status: { type: DataTypes.ENUM(...ORDER_STATUSES), allowNull: false, defaultValue: 'pending' },
      provider: gateway(),
      mode: gatewayMode(),
      providerRef: reference(),
      providerPaymentRef: reference(),
      checkoutUrl: { type: DataTypes.STRING(500), allowNull: true },
      chargeAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      chargeCurrency: { type: DataTypes.CHAR(3), allowNull: true },
      openKey: { type: DataTypes.STRING(100), allowNull: true },
      termsVersion: { type: DataTypes.STRING(40), allowNull: false },
      expiresAt: date(),
      paidAt: date(true),
      reviewReason: { type: DataTypes.STRING(300), allowNull: true },
      ...timestamps,
    },
    options('agent_orders', {
      indexes: [
        { unique: true, fields: ['open_key'], name: 'uq_agent_order_open' },
        { unique: true, fields: ['provider', 'provider_ref'], name: 'uq_agent_order_ref' },
        { fields: ['provider_payment_ref'], name: 'ix_agent_order_payment' },
        { fields: ['tenant_id', 'created_at'], name: 'ix_agent_order_tenant' },
        { fields: ['status', 'expires_at'], name: 'ix_agent_order_status' },
      ],
    }),
  )

  AgentSubscription.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      orderId: foreignKey(),
      kind: { type: DataTypes.ENUM(...PRODUCT_KINDS), allowNull: false },
      productCode: code(),
      agentCodes: { type: DataTypes.JSON, allowNull: false },
      subtotal: money(),
      taxRate: taxRateColumn(),
      tax: money(),
      total: money(),
      currency: CURRENCY,
      provider: gateway(),
      mode: gatewayMode(),
      providerRef: reference(false),
      status: { type: DataTypes.ENUM(...SUBSCRIPTION_STATES), allowNull: false, defaultValue: 'active' },
      currentPeriodStart: date(),
      currentPeriodEnd: date(),
      graceUntil: date(true),
      pausedReason: { type: DataTypes.ENUM(...PAUSE_REASONS), allowNull: true },
      cancelAtPeriodEnd: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      cancelledAt: date(true),
      lastEventAt: date(true),
      ...timestamps,
    },
    options('agent_subscriptions', {
      indexes: [
        { unique: true, fields: ['provider', 'provider_ref'], name: 'uq_agent_subscription_ref' },
        { unique: true, fields: ['order_id'], name: 'uq_agent_subscription_order' },
        { fields: ['tenant_id', 'status'], name: 'ix_agent_subscription_tenant' },
        { fields: ['status', 'current_period_end'], name: 'ix_agent_subscription_due' },
      ],
    }),
  )

  AgentPayment.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      orderId: foreignKey(),
      subscriptionId: foreignKey(true),
      provider: gateway(),
      mode: gatewayMode(),
      providerPaymentRef: reference(false),
      subtotal: money(),
      tax: money(),
      total: money(),
      currency: CURRENCY,
      status: { type: DataTypes.ENUM(...AGENT_PAYMENT_STATUSES), allowNull: false },
      paidAt: date(),
      ...timestamps,
    },
    options('agent_payments', {
      indexes: [
        { unique: true, fields: ['provider', 'provider_payment_ref'], name: 'uq_agent_payment_ref' },
        { fields: ['tenant_id', 'paid_at'], name: 'ix_agent_payment_tenant' },
        { fields: ['status', 'paid_at'], name: 'ix_agent_payment_status' },
      ],
    }),
  )

  PaymentEvent.init(
    {
      id: primaryKey,
      provider: gateway(),
      eventId: reference(false),
      type: { type: DataTypes.STRING(80), allowNull: false },
      mode: { type: DataTypes.STRING(10), allowNull: false },
      result: { type: DataTypes.ENUM(...EVENT_RESULTS), allowNull: false, defaultValue: 'processed' },
      detail: { type: DataTypes.STRING(300), allowNull: true },
      orderId: foreignKey(true),
      createdAt: DataTypes.DATE(3),
    },
    options('payment_events', {
      updatedAt: false,
      indexes: [{ unique: true, fields: ['provider', 'event_id'], name: 'uq_payment_event' }],
    }),
  )

  AgentQuota.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentCode: code(),
      periodStart: date(),
      periodEnd: date(true),
      includedRuns: counter(),
      usedRuns: counter(),
      extraRuns: counter(),
      ...timestamps,
    },
    options('agent_quotas', { indexes: [{ unique: true, fields: ['tenant_id', 'agent_code'], name: 'uq_agent_quota' }] }),
  )

  AgentTrial.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentCode: code(),
      runs: counter(),
      userId: foreignKey(),
      endsAt: date(),
      createdAt: DataTypes.DATE(3),
    },
    options('agent_trials', { updatedAt: false, indexes: [{ unique: true, fields: ['tenant_id'], name: 'uq_agent_trial_tenant' }] }),
  )

  PaymentCustomer.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      provider: gateway(),
      mode: gatewayMode(),
      providerRef: reference(false),
      createdAt: DataTypes.DATE(3),
    },
    options('payment_customers', {
      updatedAt: false,
      indexes: [{ unique: true, fields: ['tenant_id', 'provider', 'mode'], name: 'uq_payment_customer' }],
    }),
  )
}
