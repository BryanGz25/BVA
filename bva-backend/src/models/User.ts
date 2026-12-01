import bcrypt from 'bcrypt'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { config } from '../config/env.js'
import { ValidationError } from '../utils/validationError.js'
import { assertPasswordPolicy, dummyHash, PASSWORD_MAX_BYTES } from '../utils/password.js'
import { foreignKey, primaryKey, type Id } from './shared.js'

export { PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES } from '../utils/password.js'
export { ValidationError } from '../utils/validationError.js'

export const ROLES = ['owner', 'admin', 'agent', 'viewer'] as const
export const USER_STATUSES = ['active', 'invited', 'disabled'] as const
/** Área del colaborador: decide qué agentes de IA ve un usuario con rol `agent`. */
export const USER_AREAS = ['contabilidad', 'marketing', 'rrhh', 'ventas', 'operaciones', 'atencion', 'general'] as const
export type UserArea = (typeof USER_AREAS)[number]

/** Usuario tal como sale de la API (nunca incluye el hash). */
export type PublicUser = {
  id: Id
  tenantId: Id
  email: string
  fullName: string
  role: string
  status: string
  area: UserArea | null
  lastLoginAt: Date | null
  createdAt: Date
}

export type CreateUserInput = {
  tenantId: Id
  email: string
  password: string
  fullName: string
  role?: string
  area?: UserArea | null
}

type BcryptOptions = { rounds?: number }

const normalizeEmail = (email: unknown) => String(email ?? '').trim().toLowerCase()

/**
 * Usuario de un tenant. Reglas del modelo:
 *   1. Todas las consultas filtran por tenantId: un usuario de una pyme nunca ve los de otra.
 *   2. passwordHash solo guarda el hash bcrypt y nunca sale (scope por defecto lo excluye).
 */
export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare email: string
  /** Hash bcrypt ($2b$12$...). Nunca la contraseña. */
  declare passwordHash: string
  declare fullName: string
  declare role: CreationOptional<(typeof ROLES)[number]>
  declare status: CreationOptional<(typeof USER_STATUSES)[number]>
  /** null = sin área asignada (equivale a «general»). */
  declare area: CreationOptional<UserArea | null>
  declare lastLoginAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toPublic(): PublicUser {
    return {
      id: this.id,
      tenantId: this.tenantId,
      email: this.email,
      fullName: this.fullName,
      role: this.role,
      status: this.status,
      area: this.area ?? null,
      lastLoginAt: this.lastLoginAt ?? null,
      createdAt: this.createdAt,
    }
  }

  /** Hash bcrypt: incluye una sal aleatoria y el costo dentro del propio texto. */
  static async hashPassword(password: unknown, { rounds = config.bcryptRounds }: BcryptOptions = {}) {
    assertPasswordPolicy(password)
    return bcrypt.hash(password, rounds)
  }

  static async findPublicById(tenantId: Id, id: Id): Promise<PublicUser | null> {
    const user = await User.findOne({ where: { tenantId, id } })
    return user ? user.toPublic() : null
  }

  static async createUser(
    { tenantId, email, password, fullName, role = 'agent', area = null }: CreateUserInput,
    options: BcryptOptions = {},
  ): Promise<PublicUser> {
    if (!(ROLES as readonly string[]).includes(role)) throw new ValidationError('Rol no válido')
    if (area !== null && !(USER_AREAS as readonly string[]).includes(area)) throw new ValidationError('Área no válida')
    const passwordHash = await User.hashPassword(password, options)
    const user = await User.create({
      tenantId,
      email: normalizeEmail(email),
      passwordHash,
      fullName: String(fullName ?? '').trim(),
      role: role as (typeof ROLES)[number],
      status: 'active',
      area,
    })
    return user.toPublic()
  }

  /**
   * Valida correo y contraseña dentro de un tenant. Devuelve el usuario público o null.
   * Nunca dice si falló el correo o la contraseña.
   */
  static async verifyCredentials(
    tenantId: Id,
    email: unknown,
    password: unknown,
    { rounds = config.bcryptRounds }: BcryptOptions = {},
  ): Promise<PublicUser | null> {
    if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
      return null
    }
    const user = await User.scope('withPassword').findOne({
      where: { tenantId, email: normalizeEmail(email) },
    })
    const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash(rounds))
    if (!user || !matches || user.status !== 'active') return null

    user.lastLoginAt = new Date()
    // Si se sube BCRYPT_ROUNDS, el hash viejo se renueva en el siguiente inicio de sesión.
    if (bcrypt.getRounds(user.passwordHash) < rounds) {
      user.passwordHash = await bcrypt.hash(password, rounds)
    }
    await user.save()
    return user.toPublic()
  }
}

export function initUser(sequelize: Sequelize): void {
  User.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      email: { type: DataTypes.STRING(254), allowNull: false },
      passwordHash: {
        type: DataTypes.CHAR(60),
        allowNull: false,
        validate: { is: /^\$2[aby]\$/ },
      },
      fullName: { type: DataTypes.STRING(120), allowNull: false },
      role: { type: DataTypes.ENUM(...ROLES), allowNull: false, defaultValue: 'agent' },
      status: { type: DataTypes.ENUM(...USER_STATUSES), allowNull: false, defaultValue: 'active' },
      area: { type: DataTypes.ENUM(...USER_AREAS), allowNull: true, defaultValue: null },
      lastLoginAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'users',
      // El hash nunca sale en una consulta normal; hay que pedirlo con User.scope('withPassword').
      defaultScope: { attributes: { exclude: ['passwordHash'] } },
      scopes: { withPassword: { attributes: { include: ['passwordHash'] } } },
      indexes: [{ unique: true, fields: ['tenant_id', 'email'], name: 'uq_users_tenant_email' }],
    },
  )
}
