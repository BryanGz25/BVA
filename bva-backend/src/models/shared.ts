import { DataTypes } from 'sequelize'

/** Los id son BIGINT UNSIGNED: MySQL los devuelve como texto y SQLite (pruebas) como número. */
export type Id = number | string

/** Clave primaria autoincremental. */
export const primaryKey = {
  type: DataTypes.BIGINT.UNSIGNED,
  autoIncrement: true,
  primaryKey: true,
} as const

/** Clave foránea hacia otra tabla. */
export const foreignKey = (allowNull = false) => ({ type: DataTypes.BIGINT.UNSIGNED, allowNull }) as const

/** Dinero: DECIMAL(12,2), nunca FLOAT. Sequelize lo entrega como texto para no perder precisión. */
export const money = (allowNull = false) =>
  ({ type: DataTypes.DECIMAL(12, 2), allowNull, validate: { min: 0 } }) as const

export const CURRENCY = { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'CRC' } as const
