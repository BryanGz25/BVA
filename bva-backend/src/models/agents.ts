import {
  DataTypes,
  Model,
  Op,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

export const AGENT_RUN_RESULTS = ['ok', 'revisar', 'error'] as const
/** Quién disparó la ejecución: una persona en el panel, un token (n8n, integraciones) o el bot de WhatsApp. */
/** Quién lo puso a trabajar: una persona en el panel, una automatización con token, el bot de WhatsApp o su horario. */
export const AGENT_RUN_TRIGGERS = ['user', 'token', 'whatsapp', 'schedule'] as const
/** Con result = 'revisar': aprobación pedida por diseño o verificación que el motor no logró cerrar. */
export const AGENT_REVIEW_KINDS = ['approval', 'verification'] as const
export type AgentReviewKind = (typeof AGENT_REVIEW_KINDS)[number]
/** Así empieza el motivo cuando el motor agotó las correcciones (también en las filas sin review_kind). */
export const VERIFICATION_PREFIX = 'Verificación pendiente'

/** Tipo de revisión de una ejecución; las anteriores al 15/12/2026 se deducen por el motivo. */
export function reviewKindOf(run: { result: string; reviewKind?: AgentReviewKind | null; reviewReason?: string | null }): AgentReviewKind | null {
  if (run.result !== 'revisar') return null
  if (run.reviewKind) return run.reviewKind
  return run.reviewReason?.startsWith(VERIFICATION_PREFIX) ? 'verification' : 'approval'
}
/** Cómo nació una licencia: a mano (BVA), comprada, prueba gratuita o cortesía. */
export const LICENSE_SOURCES = ['manual', 'paid', 'trial', 'courtesy'] as const
export type LicenseSource = (typeof LICENSE_SOURCES)[number]

/** Los id salen siempre como texto (MySQL los da como texto y SQLite como número). */
const idOrNull = (id: Id | null | undefined) => (id === null || id === undefined ? null : String(id))

/** Catálogo de agentes que ofrece BVA (tabla `agentes` del modelo de datos). No pertenece a un tenant. */
export class Agent extends Model<InferAttributes<Agent>, InferCreationAttributes<Agent>> {
  declare id: CreationOptional<Id>
  /** facturas, rag, multimedia, contable, rrhh, atencion, analista, cumplimiento, redes */
  declare code: string
  declare name: string
  declare monthlyLicense: CreationOptional<string>
  declare currency: CreationOptional<string>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Licencia de un agente para una empresa. Se guarda el historial: no se borra, se le pone fin. */
export class AgentLicense extends Model<InferAttributes<AgentLicense>, InferCreationAttributes<AgentLicense>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentId: Id
  declare activeFrom: Date
  /** null = sigue vigente. */
  declare activeUntil: CreationOptional<Date | null>
  declare source: CreationOptional<LicenseSource>
  /** Suscripción que la paga (solo `source = paid`). */
  declare subscriptionId: CreationOptional<Id | null>
  /** Pausada (cobro fallido, reembolso, disputa o decisión de BVA): no sirve hasta reactivarse. */
  declare suspendedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  /** Condición de vigencia en una fecha (una licencia pausada no está vigente). */
  static activeAt(now: Date) {
    return {
      suspendedAt: null,
      activeFrom: { [Op.lte]: now },
      [Op.or]: [{ activeUntil: null }, { activeUntil: { [Op.gt]: now } }],
    }
  }
}

/**
 * Token para que los agentes trabajen solos (n8n, tareas programadas). Lo crea un owner o admin
 * desde la plataforma, con alcance (qué agentes) y vencimiento. Solo se guarda el hash SHA-256:
 * el token completo se muestra una única vez al crearlo.
 */
export class AgentToken extends Model<InferAttributes<AgentToken>, InferCreationAttributes<AgentToken>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** Usuario que lo creó. */
  declare createdBy: Id
  declare name: string
  /** Parte visible del token (bva_agt_<prefix>_...) para buscarlo y reconocerlo en la lista. */
  declare prefix: string
  declare tokenHash: string
  /** Códigos de agente que puede ejecutar. */
  declare scopes: string[]
  declare expiresAt: Date
  declare revokedAt: CreationOptional<Date | null>
  declare lastUsedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toPublic() {
    return {
      id: String(this.id),
      name: this.name,
      prefix: this.prefix,
      agents: this.scopes,
      expiresAt: this.expiresAt,
      revokedAt: this.revokedAt ?? null,
      lastUsedAt: this.lastUsedAt ?? null,
      createdAt: this.createdAt,
    }
  }
}

/** Bitácora de ejecuciones (tabla `ejecuciones_agente`). Solo se agrega; lo único que cambia es la aprobación. */
export class AgentRun extends Model<InferAttributes<AgentRun>, InferCreationAttributes<AgentRun>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare agentId: Id
  /** Quién la pidió con su sesión; null si la disparó un token de agente. */
  declare userId: CreationOptional<Id | null>
  declare tokenId: CreationOptional<Id | null>
  declare trigger: (typeof AGENT_RUN_TRIGGERS)[number]
  /** Resumen de la entrada, sin datos personales completos. */
  declare inputSummary: string
  declare result: (typeof AGENT_RUN_RESULTS)[number]
  declare output: CreationOptional<Record<string, unknown> | null>
  declare reviewReason: CreationOptional<string | null>
  declare error: CreationOptional<string | null>
  declare steps: number
  declare promptTokens: number
  declare completionTokens: number
  /** Parte de promptTokens servida desde la caché del proveedor (mucho más barata). */
  declare cacheHitTokens: CreationOptional<number>
  declare durationMs: number
  declare reviewKind: CreationOptional<AgentReviewKind | null>
  declare provider: CreationOptional<string | null>
  declare model: CreationOptional<string | null>
  declare approvedBy: CreationOptional<Id | null>
  declare approvedAt: CreationOptional<Date | null>
  declare executedAt: CreationOptional<Date>
  declare agent?: NonAttribute<Agent>

  toPublic() {
    return {
      id: String(this.id),
      agent: this.agent?.code ?? null,
      trigger: this.trigger,
      userId: idOrNull(this.userId),
      tokenId: idOrNull(this.tokenId),
      inputSummary: this.inputSummary,
      result: this.result,
      output: this.output ?? null,
      reviewReason: this.reviewReason ?? null,
      reviewKind: reviewKindOf(this),
      error: this.error ?? null,
      steps: this.steps,
      usage: { promptTokens: this.promptTokens, completionTokens: this.completionTokens, cacheHitTokens: this.cacheHitTokens ?? 0 },
      durationMs: this.durationMs,
      approvedBy: idOrNull(this.approvedBy),
      approvedAt: this.approvedAt ?? null,
      executedAt: this.executedAt,
    }
  }
}

export function initAgents(sequelize: Sequelize): void {
  Agent.init(
    {
      id: primaryKey,
      code: { type: DataTypes.STRING(40), allowNull: false, unique: true, validate: { is: /^[a-z]+$/ } },
      name: { type: DataTypes.STRING(100), allowNull: false },
      monthlyLicense: { ...money(), defaultValue: '0.00' },
      currency: CURRENCY,
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'agents' },
  )

  AgentLicense.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentId: foreignKey(),
      activeFrom: { type: DataTypes.DATE(3), allowNull: false },
      activeUntil: { type: DataTypes.DATE(3), allowNull: true },
      source: { type: DataTypes.ENUM(...LICENSE_SOURCES), allowNull: false, defaultValue: 'manual' },
      subscriptionId: foreignKey(true),
      suspendedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'agent_licenses',
      indexes: [
        { fields: ['tenant_id', 'agent_id', 'active_from'] },
        { fields: ['subscription_id'], name: 'ix_agent_license_subscription' },
      ],
      validate: {
        dateOrder(this: AgentLicense) {
          if (this.activeUntil && this.activeUntil <= this.activeFrom) throw new Error('La licencia debe terminar después de empezar')
        },
      },
    },
  )

  AgentToken.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      createdBy: foreignKey(),
      name: { type: DataTypes.STRING(80), allowNull: false },
      prefix: { type: DataTypes.CHAR(8), allowNull: false, unique: true, validate: { is: /^[0-9a-f]{8}$/ } },
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false, validate: { is: /^[0-9a-f]{64}$/ } },
      scopes: { type: DataTypes.JSON, allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      revokedAt: { type: DataTypes.DATE(3), allowNull: true },
      lastUsedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'agent_tokens',
      // El hash nunca sale en una consulta normal.
      defaultScope: { attributes: { exclude: ['tokenHash'] } },
      scopes: { withHash: { attributes: { include: ['tokenHash'] } } },
      // created_by: al desactivar a un usuario se revocan sus tokens (services/userAccess.ts).
      indexes: [{ fields: ['tenant_id', 'created_at'] }, { fields: ['created_by', 'revoked_at'], name: 'ix_agent_tokens_creator' }],
    },
  )

  AgentRun.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      agentId: foreignKey(),
      userId: foreignKey(true),
      tokenId: foreignKey(true),
      trigger: { type: DataTypes.ENUM(...AGENT_RUN_TRIGGERS), allowNull: false },
      inputSummary: { type: DataTypes.STRING(500), allowNull: false },
      result: { type: DataTypes.ENUM(...AGENT_RUN_RESULTS), allowNull: false },
      output: { type: DataTypes.JSON, allowNull: true },
      reviewReason: { type: DataTypes.STRING(300), allowNull: true },
      error: { type: DataTypes.STRING(300), allowNull: true },
      steps: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      promptTokens: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      completionTokens: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      cacheHitTokens: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      durationMs: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      /** Solo con result = 'revisar'. Null en las anteriores a 15/12/2026 (se deducen por el motivo). */
      reviewKind: { type: DataTypes.STRING(20), allowNull: true, validate: { isIn: [[...AGENT_REVIEW_KINDS]] } },
      /** Host del proveedor de IA (sin URL ni llave) y modelo. Null en ejecuciones anteriores a 15/12/2026. */
      provider: { type: DataTypes.STRING(100), allowNull: true },
      model: { type: DataTypes.STRING(100), allowNull: true },
      approvedBy: foreignKey(true),
      approvedAt: { type: DataTypes.DATE(3), allowNull: true },
      executedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'agent_runs',
      createdAt: 'executedAt',
      updatedAt: false,
      indexes: [
        { fields: ['tenant_id', 'executed_at'] },
        { fields: ['tenant_id', 'agent_id', 'executed_at'] },
        { fields: ['tenant_id', 'user_id', 'executed_at'] },
      ],
    },
  )
}
