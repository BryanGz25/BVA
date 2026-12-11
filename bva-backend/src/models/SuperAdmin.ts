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
/**
 * Rol dentro del equipo de BVA. owner: todo, incluido el equipo; support: empresas, solicitudes,
 * correos y seguridad; finance: suscripciones, pagos y licencias; readonly: solo mirar.
 */
export const ADMIN_ROLES = ['owner', 'support', 'finance', 'readonly'] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export type PublicSuperAdmin = {
  id: Id
  email: string
  fullName: string
  role: 'super_admin'
  adminRole: AdminRole
  twoFactor: boolean
  status: string
  lastLoginAt: Date | null
  createdAt: Date
  /** Verificación en dos pasos (app autenticadora) activa. Sin ella no se abre sesión. */
  mfaEnabled: boolean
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
  declare adminRole: CreationOptional<AdminRole>
  declare lastLoginAt: CreationOptional<Date | null>
  /** Secreto TOTP cifrado (utils/secretBox.ts). Nunca sale en claro ni en respuestas. */
  declare totpSecretSealed: CreationOptional<string | null>
  declare totpEnabledAt: CreationOptional<Date | null>
  /** Último paso de 30 s aceptado: un código no se reutiliza. */
  declare totpLastStep: CreationOptional<number | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toPublic(): PublicSuperAdmin {
    return {
      id: this.id,
      email: this.email,
      fullName: this.fullName,
      role: 'super_admin',
      adminRole: this.adminRole ?? 'owner',
      twoFactor: Boolean(this.totpEnabledAt),
      status: this.status,
      lastLoginAt: this.lastLoginAt ?? null,
      createdAt: this.createdAt,
      mfaEnabled: Boolean(this.totpEnabledAt),
    }
  }

  static findForLogin(email: unknown): Promise<SuperAdmin | null> {
    return SuperAdmin.scope('withPassword').findOne({ where: { email: normalizeEmail(email) } })
  }

  static async createAdmin(
    input: { email: string; password: string; fullName: string; adminRole?: AdminRole },
    options: BcryptOptions = {},
  ): Promise<PublicSuperAdmin> {
    const email = normalizeEmail(input.email)
    if (!EMAIL.test(email) || email.length > 254) throw new ValidationError('Correo no válido')
    const fullName = String(input.fullName ?? '').trim()
    if (!fullName || fullName.length > 120) throw new ValidationError('Indique el nombre completo')
    const passwordHash = await hashPassword(input.password, options, SUPER_ADMIN_PASSWORD_MIN_LENGTH)
    const admin = await SuperAdmin.create({ email, passwordHash, fullName, status: 'active', adminRole: input.adminRole ?? 'owner' })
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
      // Los administradores que ya existían conservan todo el acceso.
      adminRole: { type: DataTypes.ENUM(...ADMIN_ROLES), allowNull: false, defaultValue: 'owner' },
      lastLoginAt: { type: DataTypes.DATE(3), allowNull: true },
      totpSecretSealed: { type: DataTypes.TEXT, allowNull: true },
      totpEnabledAt: { type: DataTypes.DATE(3), allowNull: true },
      totpLastStep: { type: DataTypes.BIGINT, allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'super_admins',
      // El hash y el secreto del autenticador solo se piden con withPassword (ingreso y verificación).
      defaultScope: { attributes: { exclude: ['passwordHash', 'totpSecretSealed', 'totpLastStep'] } },
      scopes: { withPassword: { attributes: { include: ['passwordHash', 'totpSecretSealed', 'totpLastStep'] } } },
    },
  )
}
