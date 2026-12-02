import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare sku: string
  declare name: string
  declare description: CreationOptional<string | null>
  declare price: string
  declare currency: CreationOptional<string>
  /** Existencia actual; cada cambio queda en InventoryLog. */
  declare stock: CreationOptional<number>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export class Order extends Model<InferAttributes<Order>, InferCreationAttributes<Order>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare customerId: Id
  /** Número visible: CV-2026-000123 (único por negocio). */
  declare orderNumber: string
  declare status: CreationOptional<'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'>
  declare subtotal: string
  /** IVA. */
  declare tax: CreationOptional<string>
  declare total: string
  declare currency: CreationOptional<string>
  declare paymentMethod: CreationOptional<'sinpe' | 'card' | 'cash' | 'transfer' | 'other' | null>
  declare paidAt: CreationOptional<Date | null>
  /** Líneas del pedido (solo si se pidieron con `include`). */
  declare items?: NonAttribute<OrderItem[]>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare assignedTo: CreationOptional<Id | null>
}

/** Líneas del pedido: se borran junto con su pedido. */
export class OrderItem extends Model<InferAttributes<OrderItem>, InferCreationAttributes<OrderItem>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare orderId: Id
  declare productId: Id
  declare quantity: number
  /** Precio al momento de la compra. */
  declare unitPrice: string
  /** Se calcula solo: cantidad por precio unitario. */
  declare lineTotal: CreationOptional<string>
}

/** Bitácora de inventario: solo se inserta, nunca se edita (auditoría de cada movimiento). */
export class InventoryLog extends Model<InferAttributes<InventoryLog>, InferCreationAttributes<InventoryLog>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare productId: Id
  /** Pedido que causó el movimiento, si aplica. */
  declare orderId: CreationOptional<Id | null>
  /** Quién hizo el ajuste manual, si aplica. */
  declare userId: CreationOptional<Id | null>
  /** Positivo entra, negativo sale. */
  declare changeQty: number
  declare stockAfter: number
  declare reason: 'purchase' | 'sale' | 'return' | 'adjustment' | 'damage'
  declare note: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
}

export function initCommerce(sequelize: Sequelize): void {
  Product.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      sku: { type: DataTypes.STRING(64), allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      price: money(),
      currency: CURRENCY,
      stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'products',
      indexes: [
        { unique: true, fields: ['tenant_id', 'sku'] },
        { fields: ['tenant_id', 'is_active', 'name'] },
      ],
    },
  )

  Order.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      assignedTo: foreignKey(true),
      customerId: foreignKey(),
      orderNumber: { type: DataTypes.STRING(30), allowNull: false },
      status: {
        type: DataTypes.ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'),
        allowNull: false,
        defaultValue: 'pending',
      },
      subtotal: money(),
      tax: { ...money(), defaultValue: 0 },
      total: money(),
      currency: CURRENCY,
      paymentMethod: { type: DataTypes.ENUM('sinpe', 'card', 'cash', 'transfer', 'other'), allowNull: true },
      paidAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'orders',
      indexes: [
        { unique: true, fields: ['tenant_id', 'order_number'] },
        // Pedidos recientes y reportes por rango.
        { fields: ['tenant_id', 'created_at'] },
        // "Pedidos por despachar", el filtro más usado.
        { fields: ['tenant_id', 'status', 'created_at'] },
        // Historial de compras de un cliente.
        { fields: ['tenant_id', 'customer_id', 'created_at'] },
      ],
      validate: {
        totalMatches(this: Order) {
          const expected = Number(this.subtotal) + Number(this.tax ?? 0)
          if (Math.abs(Number(this.total) - expected) > 0.005) {
            throw new Error('El total debe ser subtotal más impuesto')
          }
        },
      },
    },
  )

  OrderItem.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      orderId: foreignKey(),
      productId: foreignKey(),
      quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, validate: { min: 1 } },
      unitPrice: money(),
      lineTotal: {
        type: DataTypes.VIRTUAL(DataTypes.DECIMAL(12, 2), ['quantity', 'unitPrice']),
        get(this: OrderItem) {
          return (this.quantity * Number(this.unitPrice)).toFixed(2)
        },
      },
    },
    {
      sequelize,
      underscored: true,
      tableName: 'order_items',
      timestamps: false,
      indexes: [
        { fields: ['tenant_id', 'order_id'] },
        // Productos más vendidos.
        { fields: ['tenant_id', 'product_id'] },
      ],
    },
  )

  InventoryLog.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      productId: foreignKey(),
      orderId: foreignKey(true),
      userId: foreignKey(true),
      changeQty: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          notZero(value: number) {
            if (value === 0) throw new Error('El movimiento no puede ser cero')
          },
        },
      },
      stockAfter: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 0 } },
      reason: { type: DataTypes.ENUM('purchase', 'sale', 'return', 'adjustment', 'damage'), allowNull: false },
      note: { type: DataTypes.STRING(255), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'inventory_logs',
      updatedAt: false,
      indexes: [
        // Kardex de un producto.
        { fields: ['tenant_id', 'product_id', 'created_at'] },
        { fields: ['tenant_id', 'order_id'] },
        { fields: ['tenant_id', 'user_id'] },
      ],
    },
  )
}
