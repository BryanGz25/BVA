import {
  DataTypes,
  Model,
  Op,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { primaryKey, CURRENCY, type Id } from './shared.js'

export const TENANT_INDUSTRIES = ['services', 'health', 'tourism', 'ecommerce', 'other'] as const
export const TENANT_STATUSES = ['trial', 'active', 'suspended', 'cancelled'] as const

/**
 * Tenant: cada pyme cliente. La baja es lógica (status = 'cancelled'); nunca se borra un negocio con datos.
 */
export class Tenant extends Model<InferAttributes<Tenant>, InferCreationAttributes<Tenant>> {
  declare id: CreationOptional<Id>
  /** Identificador en URL: clinica-vida */
  declare slug: string
  declare name: string
  declare industry: CreationOptional<(typeof TENANT_INDUSTRIES)[number]>
  /** Acento de marca blanca. */
  declare primaryColor: CreationOptional<string>
  declare logoUrl: CreationOptional<string | null>
  declare country: CreationOptional<string>
  declare timezone: CreationOptional<string>
  declare currency: CreationOptional<string>
  declare status: CreationOptional<(typeof TENANT_STATUSES)[number]>
  /**
   * Empresa de la plataforma (BVA). Solo ella ve y ejecuta los agentes internos y la cartera de
   * todas las empresas. Nunca se fija desde la API: lo marcan el seed o el arranque
   * (`BVA_PLATFORM_TENANT_SLUG`), ver `services/platformTenant.ts`.
   */
  declare isPlatform: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  /** Negocio visible para la web: en prueba o activo. */
  static findActiveBySlug(slug: unknown): Promise<Tenant | null> {
    return Tenant.findOne({
      where: { slug: String(slug ?? ''), status: { [Op.in]: ['trial', 'active'] } },
    })
  }
}

export function initTenant(sequelize: Sequelize): void {
  Tenant.init(
    {
      id: primaryKey,
      slug: {
        type: DataTypes.STRING(63),
        allowNull: false,
        unique: true,
        validate: { is: /^[a-z0-9]+(-[a-z0-9]+)*$/ },
      },
      name: { type: DataTypes.STRING(150), allowNull: false },
      industry: { type: DataTypes.ENUM(...TENANT_INDUSTRIES), allowNull: false, defaultValue: 'other' },
      primaryColor: {
        type: DataTypes.CHAR(7),
        allowNull: false,
        defaultValue: '#2F5BFF',
        validate: { is: /^#[0-9A-Fa-f]{6}$/ },
      },
      logoUrl: { type: DataTypes.STRING(500), allowNull: true },
      country: { type: DataTypes.CHAR(2), allowNull: false, defaultValue: 'CR' },
      timezone: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'America/Costa_Rica' },
      currency: CURRENCY,
      status: { type: DataTypes.ENUM(...TENANT_STATUSES), allowNull: false, defaultValue: 'trial' },
      isPlatform: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'tenants', indexes: [{ fields: ['status'] }] },
  )
}
