import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { ValidationError } from '../utils/validationError.js'
import { hashPassword, SUPER_ADMIN_PASSWORD_MIN_LENGTH, type BcryptOptions } from '../utils/password.js'
import { primaryKey, type Id } from './shared.js'

export const ADMIN_STATUSES = ['active', 'disabled'] as const

export type PublicSuperAdmin = {
  id: Id
  email: string
  fullName: string
  role: 'super_admin'
  status: string
  lastLoginAt: Date | null
  createdAt: Date
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const normalizeEmail = (email: unknown) => String(email ?? '').trim().toLowerCase()

/**
 * Super administrador de BVA: no pertenece a ninguna empresa (sin tenantId) y gestiona todas.
 * Tiene su propia tabla y su propio inicio de sesión. La contraseña pide 12 caracteres como mínimo.
 */
export class SuperAdmin extends Model<InferAttributes<SuperAdmin>, InferCreationAttributes<SuperAdmin>> {
  declare id: CreationOptional<Id>
  declare email: string
  declare passwordHash: string
  declare fullName: string
  declare status: CreationOptional<(typeof ADMIN_STATUSES)[number]>
  declare lastLoginAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toPublic(): PublicSuperAdmin {
    return {
      id: this.id,
      email: this.email,
      fullName: this.fullName,
      role: 'super_admin',
      status: this.status,
      lastLoginAt: this.lastLoginAt ?? null,
      createdAt: this.createdAt,
    }
  }

  static findForLogin(email: unknown): Promise<SuperAdmin | null> {
    return SuperAdmin.scope('withPassword').findOne({ where: { email: normalizeEmail(email) } })
  }

  static async createAdmin(
    input: { email: string; password: string; fullName: string },
    options: BcryptOptions = {},
  ): Promise<PublicSuperAdmin> {
    const email = normalizeEmail(input.email)
    if (!EMAIL.test(email) || email.length > 254) throw new ValidationError('Correo no válido')
    const fullName = String(input.fullName ?? '').trim()
    if (!fullName || fullName.length > 120) throw new ValidationError('Indique el nombre completo')
    const passwordHash = await hashPassword(input.password, options, SUPER_ADMIN_PASSWORD_MIN_LENGTH)
    const admin = await SuperAdmin.create({ email, passwordHash, fullName, status: 'active' })
    return admin.toPublic()
  }
}

export function initSuperAdmin(sequelize: Sequelize): void {
  SuperAdmin.init(
    {
      id: primaryKey,
      email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.CHAR(60), allowNull: false, validate: { is: /^\$2[aby]\$/ } },
      fullName: { type: DataTypes.STRING(120), allowNull: false },
      status: { type: DataTypes.ENUM(...ADMIN_STATUSES), allowNull: false, defaultValue: 'active' },
      lastLoginAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'super_admins',
      defaultScope: { attributes: { exclude: ['passwordHash'] } },
      scopes: { withPassword: { attributes: { include: ['passwordHash'] } } },
    },
  )
}
