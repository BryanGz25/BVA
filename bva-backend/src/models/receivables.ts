import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

export const RECEIVABLE_STATUSES = ['open', 'partial', 'paid', 'cancelled'] as const

/** Cuenta por cobrar: factura emitida a un cliente que todavía no paga completa. */
export class Receivable extends Model<InferAttributes<Receivable>, InferCreationAttributes<Receivable>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare customerId: Id
  declare orderId: CreationOptional<Id | null>
  /** Consecutivo de la factura emitida. */
  declare number: string
  /** AAAA-MM-DD */
  declare issuedAt: string
  declare dueDate: string
  declare amount: string
  declare paidAmount: CreationOptional<string>
  declare currency: CreationOptional<string>
  declare status: CreationOptional<(typeof RECEIVABLE_STATUSES)[number]>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initReceivables(sequelize: Sequelize): void {
  Receivable.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      customerId: foreignKey(),
      orderId: foreignKey(true),
      number: { type: DataTypes.STRING(40), allowNull: false },
      issuedAt: { type: DataTypes.DATEONLY, allowNull: false },
      dueDate: { type: DataTypes.DATEONLY, allowNull: false },
      amount: money(),
      paidAmount: { ...money(), defaultValue: '0.00' },
      currency: CURRENCY,
      status: { type: DataTypes.ENUM(...RECEIVABLE_STATUSES), allowNull: false, defaultValue: 'open' },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'receivables',
      indexes: [
        { unique: true, fields: ['tenant_id', 'number'] },
        { fields: ['tenant_id', 'status', 'due_date'] },
        { fields: ['tenant_id', 'customer_id'] },
      ],
      validate: {
        consistent(this: Receivable) {
          if (this.dueDate < this.issuedAt) throw new Error('El vencimiento no puede ser antes de la emisión')
          if (Number(this.paidAmount ?? 0) > Number(this.amount)) throw new Error('Lo pagado no puede superar el monto')
        },
      },
    },
  )
}
