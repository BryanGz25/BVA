import {
  DataTypes,
  Model,
  Op,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
  type Transaction,
} from 'sequelize'
import { CURRENCY, foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Módulos habilitados por empresa ───────────── */

/** Un módulo del catálogo (config/modules.ts) encendido o apagado para una empresa. */
export class TenantModule extends Model<InferAttributes<TenantModule>, InferCreationAttributes<TenantModule>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare moduleKey: string
  declare enabled: boolean
  declare updatedBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  /**
   * Claves de los módulos activos de una empresa. Dentro de una transacción hay que pasarla: en
   * MySQL otra conexión no ve los cambios aún sin confirmar.
   */
  static async enabledKeys(tenantId: Id, transaction?: Transaction): Promise<string[]> {
    const rows = await TenantModule.findAll({ where: { tenantId, enabled: true }, transaction })
    return rows.map((row) => row.moduleKey).sort()
  }
}

/* ───────────── Promociones y campañas ───────────── */

export const CAMPAIGN_KINDS = ['promotion', 'campaign'] as const
export const CAMPAIGN_STATUSES = ['draft', 'active', 'paused'] as const

/**
 * Promoción o campaña creada por el super administrador. Con tenantId vacío aplica a todas las
 * empresas; con tenantId, solo a esa. Se muestra en la página del cliente mientras está activa,
 * dentro de sus fechas y la empresa tenga el módulo "campaigns".
 */
export class Campaign extends Model<InferAttributes<Campaign>, InferCreationAttributes<Campaign>> {
  declare id: CreationOptional<Id>
  declare tenantId: CreationOptional<Id | null>
  declare kind: (typeof CAMPAIGN_KINDS)[number]
  declare title: string
  declare description: CreationOptional<string | null>
  declare discountPercent: CreationOptional<number | null>
  declare imageUrl: CreationOptional<string | null>
  declare ctaLabel: CreationOptional<string | null>
  declare ctaUrl: CreationOptional<string | null>
  declare startsAt: Date
  declare endsAt: Date
  declare status: CreationOptional<(typeof CAMPAIGN_STATUSES)[number]>
  declare createdBy: Id
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  /** Las que se ven hoy en la página de una empresa. */
  static visibleFor(tenantId: Id, now = new Date()): Promise<Campaign[]> {
    return Campaign.findAll({
      where: {
        status: 'active',
        startsAt: { [Op.lte]: now },
        endsAt: { [Op.gte]: now },
        [Op.or]: [{ tenantId: null }, { tenantId }],
      },
      order: [['startsAt', 'DESC']],
      limit: 20,
    })
  }
}

/* ───────────── Solicitudes (CRM de BVA) ───────────── */

export const REQUEST_TYPES = ['contact', 'purchase'] as const
export const REQUEST_STATUSES = ['new', 'in_progress', 'won', 'lost', 'closed'] as const
export const OFFERINGS = ['white_page', 'modular'] as const

/** Quien contacta o compra: formulario de la web de BVA o de la página de un cliente. */
export class ClientRequest extends Model<InferAttributes<ClientRequest>, InferCreationAttributes<ClientRequest>> {
  declare id: CreationOptional<Id>
  declare tenantId: CreationOptional<Id | null>
  declare type: (typeof REQUEST_TYPES)[number]
  declare status: CreationOptional<(typeof REQUEST_STATUSES)[number]>
  declare name: string
  declare email: string
  declare phone: CreationOptional<string | null>
  declare businessType: CreationOptional<string | null>
  declare message: CreationOptional<string | null>
  declare offering: CreationOptional<(typeof OFFERINGS)[number] | null>
  declare amount: CreationOptional<string | null>
  declare currency: CreationOptional<string>
  declare source: CreationOptional<string>
  declare assignedTo: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export class RequestNote extends Model<InferAttributes<RequestNote>, InferCreationAttributes<RequestNote>> {
  declare id: CreationOptional<Id>
  declare requestId: Id
  declare authorId: Id
  declare body: string
  declare createdAt: CreationOptional<Date>
}

export const MESSAGE_SENDERS = ['client', 'bva'] as const

/**
 * Conversación visible con quien hizo la solicitud (a diferencia de RequestNote, que es interna).
 * La persona escribe desde /seguimiento con su código y su correo; BVA responde desde el panel.
 */
export class RequestMessage extends Model<InferAttributes<RequestMessage>, InferCreationAttributes<RequestMessage>> {
  declare id: CreationOptional<Id>
  declare requestId: Id
  declare sender: (typeof MESSAGE_SENDERS)[number]
  /** Super administrador que respondió; null cuando escribe la persona. */
  declare authorId: CreationOptional<Id | null>
  declare body: string
  declare createdAt: CreationOptional<Date>
}

/* ───────────── Agentes de inteligencia artificial ───────────── */

export const AGENT_PROVIDERS = ['openai', 'anthropic', 'deepseek', 'n8n', 'other'] as const
export const AGENT_STATUSES = ['draft', 'active', 'paused'] as const

/**
 * Configuración de un agente de IA. Con tenantId vacío es una plantilla global.
 * Nunca guarda claves de API: `credentialRef` es solo el nombre del secreto en el servidor.
 *
 * @deprecated No ejecuta nada: los agentes que corren son los del paquete `../agents`
 * (modelos `Agent`, `AgentLicense`, `AgentRun`). `webhookUrl` y `credentialRef` no los lee
 * ningún proceso. Se conserva la tabla (y `/admin/ai-agents`) sin ampliarla; ver README.
 */
export class AiAgent extends Model<InferAttributes<AiAgent>, InferCreationAttributes<AiAgent>> {
  declare id: CreationOptional<Id>
  declare tenantId: CreationOptional<Id | null>
  declare name: string
  declare description: CreationOptional<string | null>
  declare provider: (typeof AGENT_PROVIDERS)[number]
  declare model: CreationOptional<string | null>
  declare systemPrompt: string
  declare webhookUrl: CreationOptional<string | null>
  declare credentialRef: CreationOptional<string | null>
  declare status: CreationOptional<(typeof AGENT_STATUSES)[number]>
  declare createdBy: Id
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initPlatform(sequelize: Sequelize): void {
  const timestamps = { createdAt: DataTypes.DATE(3), updatedAt: DataTypes.DATE(3) }

  TenantModule.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      moduleKey: { type: DataTypes.STRING(40), allowNull: false },
      enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      updatedBy: foreignKey(true),
      ...timestamps,
    },
    {
      sequelize,
      underscored: true,
      tableName: 'tenant_modules',
      indexes: [{ unique: true, fields: ['tenant_id', 'module_key'], name: 'uq_tenant_modules' }],
    },
  )

  Campaign.init(
    {
      id: primaryKey,
      tenantId: foreignKey(true),
      kind: { type: DataTypes.ENUM(...CAMPAIGN_KINDS), allowNull: false },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.STRING(1000), allowNull: true },
      discountPercent: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true, validate: { min: 1, max: 100 } },
      imageUrl: { type: DataTypes.STRING(500), allowNull: true },
      ctaLabel: { type: DataTypes.STRING(60), allowNull: true },
      ctaUrl: { type: DataTypes.STRING(500), allowNull: true },
      startsAt: { type: DataTypes.DATE(3), allowNull: false },
      endsAt: { type: DataTypes.DATE(3), allowNull: false },
      status: { type: DataTypes.ENUM(...CAMPAIGN_STATUSES), allowNull: false, defaultValue: 'draft' },
      createdBy: foreignKey(),
      ...timestamps,
    },
    {
      sequelize,
      underscored: true,
      tableName: 'campaigns',
      indexes: [{ fields: ['status', 'starts_at', 'ends_at'] }, { fields: ['tenant_id'] }],
      validate: {
        datesOrder(this: Campaign) {
          if (this.endsAt <= this.startsAt) throw new Error('La fecha de fin debe ser posterior a la de inicio')
        },
      },
    },
  )

  ClientRequest.init(
    {
      id: primaryKey,
      tenantId: foreignKey(true),
      type: { type: DataTypes.ENUM(...REQUEST_TYPES), allowNull: false },
      status: { type: DataTypes.ENUM(...REQUEST_STATUSES), allowNull: false, defaultValue: 'new' },
      name: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: false },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      businessType: { type: DataTypes.STRING(80), allowNull: true },
      message: { type: DataTypes.TEXT, allowNull: true, validate: { len: [0, 2000] } },
      offering: { type: DataTypes.ENUM(...OFFERINGS), allowNull: true },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: true, validate: { min: 0 } },
      currency: CURRENCY,
      source: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'web' },
      assignedTo: foreignKey(true),
      ...timestamps,
    },
    {
      sequelize,
      underscored: true,
      tableName: 'client_requests',
      indexes: [{ fields: ['status', 'created_at'] }, { fields: ['tenant_id', 'created_at'] }, { fields: ['email'] }],
    },
  )

  RequestNote.init(
    {
      id: primaryKey,
      requestId: foreignKey(),
      authorId: foreignKey(),
      body: { type: DataTypes.STRING(2000), allowNull: false },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'request_notes', updatedAt: false, indexes: [{ fields: ['request_id'] }] },
  )

  RequestMessage.init(
    {
      id: primaryKey,
      requestId: foreignKey(),
      sender: { type: DataTypes.ENUM(...MESSAGE_SENDERS), allowNull: false },
      authorId: foreignKey(true),
      body: { type: DataTypes.STRING(2000), allowNull: false },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'request_messages', updatedAt: false, indexes: [{ fields: ['request_id', 'id'] }] },
  )

  AiAgent.init(
    {
      id: primaryKey,
      tenantId: foreignKey(true),
      name: { type: DataTypes.STRING(120), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: true },
      provider: { type: DataTypes.ENUM(...AGENT_PROVIDERS), allowNull: false },
      model: { type: DataTypes.STRING(80), allowNull: true },
      systemPrompt: { type: DataTypes.TEXT, allowNull: false, validate: { len: [1, 8000] } },
      webhookUrl: { type: DataTypes.STRING(500), allowNull: true },
      credentialRef: { type: DataTypes.STRING(80), allowNull: true },
      status: { type: DataTypes.ENUM(...AGENT_STATUSES), allowNull: false, defaultValue: 'draft' },
      createdBy: foreignKey(),
      ...timestamps,
    },
    { sequelize, underscored: true, tableName: 'ai_agents', indexes: [{ fields: ['tenant_id', 'status'] }] },
  )
}
