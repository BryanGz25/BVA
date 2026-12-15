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
import { DECOR_MODES, type DecorMode } from '../config/decor.js'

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
  /**
   * Empresa de prueba (demo, QA): las cifras de la plataforma (valor de agentes) pueden excluirla.
   * Solo la marca el super administrador; null = empresa real.
   */
  declare isTest: CreationOptional<boolean | null>
  /** Datos legales y de cobro (factura electrónica): razón social, cédula jurídica o física. */
  declare legalName: CreationOptional<string | null>
  declare legalId: CreationOptional<string | null>
  declare phone: CreationOptional<string | null>
  declare billingEmail: CreationOptional<string | null>
  declare address: CreationOptional<string | null>
  /** Por qué se suspendió o canceló (lo ve BVA). */
  declare statusReason: CreationOptional<string | null>
  /** Decoración de temporada de su página pública (`config/decor.ts`). */
  declare decor: CreationOptional<DecorMode>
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
      isTest: { type: DataTypes.BOOLEAN, allowNull: true },
      legalName: { type: DataTypes.STRING(150), allowNull: true },
      legalId: { type: DataTypes.STRING(30), allowNull: true },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      billingEmail: { type: DataTypes.STRING(254), allowNull: true },
      address: { type: DataTypes.STRING(300), allowNull: true },
      statusReason: { type: DataTypes.STRING(300), allowNull: true },
      decor: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'off', validate: { isIn: [[...DECOR_MODES]] } },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'tenants', indexes: [{ fields: ['status'] }] },
  )
}
