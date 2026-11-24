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
import { foreignKey, primaryKey, type Id } from './shared.js'

/** bcrypt solo usa los primeros 72 bytes: una clave más larga se truncaría sin avisar. */
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 72

export const ROLES = ['owner', 'admin', 'agent', 'viewer'] as const
export const USER_STATUSES = ['active', 'invited', 'disabled'] as const

/** Dato de entrada no válido (el controlador lo convierte en 400). */
export class ValidationError extends Error {}

/** Usuario tal como sale de la API (nunca incluye el hash). */
export type PublicUser = {
  id: Id
  tenantId: Id
  email: string
  fullName: string
  role: string
  status: string
  lastLoginAt: Date | null
  createdAt: Date
}

export type CreateUserInput = {
  tenantId: Id
  email: string
  password: string
  fullName: string
  role?: string
}

type BcryptOptions = { rounds?: number }

const normalizeEmail = (email: unknown) => String(email ?? '').trim().toLowerCase()

function assertPasswordPolicy(password: unknown): asserts password is string {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    throw new ValidationError(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`)
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw new ValidationError(`La contraseña no puede pasar de ${PASSWORD_MAX_BYTES} bytes`)
  }
}

// Hash de relleno: si el correo no existe se compara igual contra él. Así la respuesta
// tarda lo mismo y no revela qué correos están registrados.
const dummyHashes = new Map<number, string>()
function dummyHash(rounds: number): string {
  let hash = dummyHashes.get(rounds)
  if (!hash) {
    hash = bcrypt.hashSync('bva-dummy-password', rounds)
    dummyHashes.set(rounds, hash)
  }
  return hash
}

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
    { tenantId, email, password, fullName, role = 'agent' }: CreateUserInput,
    options: BcryptOptions = {},
  ): Promise<PublicUser> {
    if (!(ROLES as readonly string[]).includes(role)) throw new ValidationError('Rol no válido')
    const passwordHash = await User.hashPassword(password, options)
    const user = await User.create({
      tenantId,
      email: normalizeEmail(email),
      passwordHash,
      fullName: String(fullName ?? '').trim(),
      role: role as (typeof ROLES)[number],
      status: 'active',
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
