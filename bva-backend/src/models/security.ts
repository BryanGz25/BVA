import { randomUUID } from 'node:crypto'
import {
  DataTypes,
  Model,
  Op,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
  type Transaction,
  type WhereOptions,
} from 'sequelize'
import { config } from '../config/env.js'
import { sanitizeForAudit } from '../utils/sanitize.js'
import { foreignKey, primaryKey, type Id } from './shared.js'

export type SubjectKind = 'super_admin' | 'user'

/* ───────────── Sesión ───────────── */

/**
 * Sesión en el servidor. El JWT de la cookie solo es válido mientras su sesión exista, no esté
 * revocada, tenga actividad en los últimos minutos de inactividad y no pase su vida máxima.
 */
export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  declare id: string
  declare kind: SubjectKind
  declare subjectId: Id
  declare tenantId: CreationOptional<Id | null>
  declare ip: string
  declare userAgent: CreationOptional<string | null>
  declare lastActivityAt: Date
  /** Vida máxima absoluta: pasado este momento no se puede renovar. */
  declare expiresAt: Date
  declare revokedAt: CreationOptional<Date | null>
  declare revokedReason: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>

  static start(input: {
    kind: SubjectKind
    subjectId: Id
    tenantId: Id | null
    ip: string
    userAgent: string | null
  }): Promise<Session> {
    const now = Date.now()
    return Session.create({
      id: randomUUID(),
      ...input,
      userAgent: input.userAgent?.slice(0, 200) ?? null,
      lastActivityAt: new Date(now),
      expiresAt: new Date(now + config.session.absoluteMs),
    })
  }

  /**
   * Marca actividad si la sesión sigue vigente (de forma atómica) y la devuelve; si venció
   * por inactividad o por su vida máxima, la revoca y devuelve null.
   *
   * La vigencia se decide leyendo la fila, no con las filas afectadas: Sequelize conecta a MySQL
   * con `-FOUND_ROWS`, así que cuenta filas *cambiadas*. Dos peticiones en el mismo segundo
   * (DATETIME no guarda milisegundos) dan 0 en la segunda aunque la sesión esté vigente.
   */
  static async touch(id: string, now = new Date()): Promise<Session | null> {
    const where = { id, ...Session.activeWhere(now) }
    await Session.update({ lastActivityAt: now }, { where })
    const session = await Session.findOne({ where })
    if (!session) await Session.revoke(id, 'expired')
    return session
  }

  static async revoke(id: string, reason: string): Promise<void> {
    await Session.update({ revokedAt: new Date(), revokedReason: reason }, { where: { id, revokedAt: null } })
  }

  /** Revoca todas las sesiones abiertas de una cuenta (en lote). Devuelve cuántas cerró. */
  static async revokeAllFor(kind: SubjectKind, subjectId: Id, reason: string, { transaction }: { transaction?: Transaction } = {}): Promise<number> {
    const [affected] = await Session.update(
      { revokedAt: new Date(), revokedReason: reason },
      { where: { kind, subjectId, revokedAt: null }, transaction },
    )
    return affected
  }

  /** Revoca en un solo UPDATE las sesiones de todos los usuarios de una empresa. */
  static async revokeAllForTenant(tenantId: Id, reason: string, { transaction }: { transaction?: Transaction } = {}): Promise<number> {
    const [affected] = await Session.update(
      { revokedAt: new Date(), revokedReason: reason },
      { where: { kind: 'user', tenantId, revokedAt: null }, transaction },
    )
    return affected
  }

  /** Condición de una sesión vigente: sin revocar, con actividad reciente y dentro de su vida máxima. */
  static activeWhere(now = new Date()): WhereOptions<InferAttributes<Session>> {
    return {
      revokedAt: null,
      lastActivityAt: { [Op.gte]: new Date(now.getTime() - config.session.idleMs) },
      expiresAt: { [Op.gt]: now },
    }
  }

  /**
   * Borra las sesiones que terminaron (revocadas, vencidas o inactivas) hace más de `days` días.
   * Se llama cada hora desde el arranque, igual que la limpieza de intentos de ingreso.
   */
  static pruneEndedBefore(days: number, now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - days * 86_400_000)
    return Session.destroy({
      where: {
        [Op.or]: [{ revokedAt: { [Op.lt]: cutoff } }, { expiresAt: { [Op.lt]: cutoff } }, { lastActivityAt: { [Op.lt]: cutoff } }],
      },
    })
  }
}

/* ───────────── Intentos de ingreso ───────────── */

/** Historial de ingresos (correctos y fallidos). Los fallidos "contados" alimentan el bloqueo. */
export class LoginAttempt extends Model<InferAttributes<LoginAttempt>, InferCreationAttributes<LoginAttempt>> {
  declare id: CreationOptional<Id>
  declare kind: SubjectKind
  declare tenantId: CreationOptional<Id | null>
  /** Cuenta real, si el correo existe. Los intentos con correos inventados quedan en null. */
  declare subjectId: CreationOptional<Id | null>
  declare identifier: string
  declare ip: string
  declare userAgent: CreationOptional<string | null>
  declare success: boolean
  /** Falso cuando un ingreso correcto o un desbloqueo reinició la cuenta de fallos. */
  declare counted: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>

  static countFailures(filter: { kind: SubjectKind; subjectId: Id } | { ip: string }): Promise<number> {
    const since = new Date(Date.now() - config.lockout.windowMs)
    const where: WhereOptions<InferAttributes<LoginAttempt>> = {
      success: false,
      counted: true,
      createdAt: { [Op.gte]: since },
      ...('ip' in filter ? { ip: filter.ip } : { kind: filter.kind, subjectId: filter.subjectId }),
    }
    return LoginAttempt.count({ where })
  }

  /** Reinicia la cuenta de fallos (tras un ingreso correcto o un desbloqueo). */
  static async resetFailures(
    filter: { kind: SubjectKind; subjectId: Id } | { ip: string },
    { transaction }: { transaction?: Transaction } = {},
  ): Promise<void> {
    const where: WhereOptions<InferAttributes<LoginAttempt>> = {
      success: false,
      counted: true,
      ...('ip' in filter ? { ip: filter.ip } : { kind: filter.kind, subjectId: filter.subjectId }),
    }
    await LoginAttempt.update({ counted: false }, { where, transaction })
  }

  /** Borra el historial viejo (se llama cada hora desde el arranque). */
  static pruneOlderThan(days: number): Promise<number> {
    return LoginAttempt.destroy({ where: { createdAt: { [Op.lt]: new Date(Date.now() - days * 86_400_000) } } })
  }
}

/* ───────────── Bloqueos ───────────── */

/**
 * Caché corta (en memoria, por proceso) de «¿esta IP está bloqueada?». `blockedIpGuard` lo consulta
 * en cada petición; así no va a la base cada vez. Bloquear o liberar en este proceso la invalida;
 * en otras instancias el cambio tarda como máximo IP_CACHE_MS en notarse.
 */
const IP_CACHE_MS = 30_000
const IP_CACHE_MAX = 10_000
const ipCache = new Map<string, { blocked: boolean; until: number }>()

/** Solo para pruebas y para invalidar tras cambios: vacía la caché de IP bloqueadas. */
export function clearIpBlockCache(ip?: string): void {
  if (ip === undefined) ipCache.clear()
  else ipCache.delete(ip)
}

const isUniqueError = (error: unknown) => (error as { name?: string } | null)?.name === 'SequelizeUniqueConstraintError'

/**
 * Bloqueo por IP o por cuenta. Solo un super administrador puede liberarlo (releasedAt).
 * `activeKey` (`ip:<ip>` o `user:<tipo>:<id>`) es única mientras el bloqueo está activo y pasa a
 * null al liberarlo: dos peticiones simultáneas no pueden crear dos bloqueos iguales.
 */
export class SecurityBlock extends Model<InferAttributes<SecurityBlock>, InferCreationAttributes<SecurityBlock>> {
  declare id: CreationOptional<Id>
  declare kind: 'ip' | 'user'
  declare ip: CreationOptional<string | null>
  declare subjectKind: CreationOptional<SubjectKind | null>
  declare subjectId: CreationOptional<Id | null>
  /** Texto para mostrar: la IP o el correo de la cuenta. */
  declare label: string
  declare reason: string
  declare createdBy: CreationOptional<Id | null>
  declare releasedAt: CreationOptional<Date | null>
  declare releasedBy: CreationOptional<Id | null>
  declare activeKey: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>

  static async isIpBlocked(ip: string, { transaction }: { transaction?: Transaction } = {}): Promise<boolean> {
    return (await SecurityBlock.count({ where: { kind: 'ip', ip, releasedAt: null }, transaction })) > 0
  }

  /** Como `isIpBlocked`, pero con la caché corta en memoria. Lo usa `blockedIpGuard`. */
  static async isIpBlockedCached(ip: string, now = Date.now()): Promise<boolean> {
    const hit = ipCache.get(ip)
    if (hit && hit.until > now) return hit.blocked
    const blocked = await SecurityBlock.isIpBlocked(ip)
    if (ipCache.size >= IP_CACHE_MAX) ipCache.clear()
    ipCache.set(ip, { blocked, until: now + IP_CACHE_MS })
    return blocked
  }

  static async isUserBlocked(kind: SubjectKind, subjectId: Id): Promise<boolean> {
    return (await SecurityBlock.count({ where: { kind: 'user', subjectKind: kind, subjectId, releasedAt: null } })) > 0
  }

  /**
   * Bloquea una IP si no lo estaba. Devuelve true si creó el bloqueo. Es idempotente aun con
   * peticiones simultáneas: la clave única `activeKey` deja pasar solo una.
   */
  static async blockIp(ip: string, reason: string, createdBy: Id | null = null, { transaction }: { transaction?: Transaction } = {}): Promise<boolean> {
    if (await SecurityBlock.isIpBlocked(ip, { transaction })) return false
    try {
      await SecurityBlock.create({ kind: 'ip', ip, label: ip, reason, createdBy, activeKey: `ip:${ip}` }, { transaction })
    } catch (error) {
      if (isUniqueError(error)) return false
      throw error
    } finally {
      clearIpBlockCache(ip)
    }
    return true
  }

  /** Bloquea una cuenta, cierra todas sus sesiones y devuelve true si creó el bloqueo. */
  static async blockUser(
    kind: SubjectKind,
    subjectId: Id,
    label: string,
    reason: string,
    createdBy: Id | null = null,
  ): Promise<boolean> {
    await Session.revokeAllFor(kind, subjectId, 'blocked')
    if (await SecurityBlock.isUserBlocked(kind, subjectId)) return false
    try {
      await SecurityBlock.create({ kind: 'user', subjectKind: kind, subjectId, label, reason, createdBy, activeKey: `user:${kind}:${subjectId}` })
    } catch (error) {
      if (isUniqueError(error)) return false
      throw error
    }
    return true
  }

  /**
   * Libera un bloqueo y reinicia los fallos que lo causaron. Solo lo llama el super administrador.
   * UPDATE condicional (solo si sigue activo): dos liberaciones simultáneas no se registran dos veces.
   */
  static async release(id: Id, adminId: Id, { transaction }: { transaction?: Transaction } = {}): Promise<SecurityBlock | null> {
    const [affected] = await SecurityBlock.update(
      { releasedAt: new Date(), releasedBy: adminId, activeKey: null },
      { where: { id, releasedAt: null }, transaction },
    )
    if (!affected) return null
    const block = await SecurityBlock.findByPk(id, { transaction })
    if (!block) return null
    if (block.kind === 'ip' && block.ip) {
      await LoginAttempt.resetFailures({ ip: block.ip }, { transaction })
      clearIpBlockCache(block.ip)
    }
    if (block.kind === 'user' && block.subjectKind && block.subjectId != null) {
      await LoginAttempt.resetFailures({ kind: block.subjectKind, subjectId: block.subjectId }, { transaction })
    }
    return block
  }
}

/* ───────────── Bitácora ───────────── */

export type ActorKind = 'super_admin' | 'user' | 'anonymous' | 'system'

export type AuditContext = {
  actorKind: ActorKind
  actorId: Id | null
  actorLabel: string | null
  ip: string | null
  userAgent: string | null
}

export type AuditEntry = {
  action: string
  tenantId?: Id | null
  entityType?: string | null
  entityId?: Id | null
  /** Detalle: valores anteriores y nuevos, sin secretos (se limpia antes de guardar). */
  metadata?: unknown
}

/** La bitácora guarda un objeto JSON limpio de secretos; un valor suelto se envuelve en { value }. */
function toMetadata(raw: unknown): Record<string, unknown> | null {
  if (raw === undefined || raw === null) return null
  const clean = sanitizeForAudit(raw)
  return clean && typeof clean === 'object' && !Array.isArray(clean) ? (clean as Record<string, unknown>) : { value: clean }
}

/**
 * Bitácora: registro de todo lo que se hace. Solo se agrega; las filas no se pueden
 * modificar ni borrar (los ganchos lanzan error) para que el historial sea confiable.
 */
export class AuditLog extends Model<InferAttributes<AuditLog>, InferCreationAttributes<AuditLog>> {
  declare id: CreationOptional<Id>
  declare actorKind: ActorKind
  declare actorId: CreationOptional<Id | null>
  declare actorLabel: CreationOptional<string | null>
  declare tenantId: CreationOptional<Id | null>
  declare action: string
  declare entityType: CreationOptional<string | null>
  declare entityId: CreationOptional<string | null>
  declare metadata: CreationOptional<Record<string, unknown> | null>
  declare ip: CreationOptional<string | null>
  declare userAgent: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>

  static record(context: AuditContext, entry: AuditEntry, transaction?: Transaction): Promise<AuditLog> {
    return AuditLog.create(
      {
        actorKind: context.actorKind,
        actorId: context.actorId,
        actorLabel: context.actorLabel?.slice(0, 254) ?? null,
        tenantId: entry.tenantId ?? null,
        action: entry.action.slice(0, 80),
        entityType: entry.entityType ?? null,
        entityId: entry.entityId == null ? null : String(entry.entityId),
        metadata: toMetadata(entry.metadata),
        ip: context.ip,
        userAgent: context.userAgent?.slice(0, 200) ?? null,
      },
      { transaction },
    )
  }
}

export function initSecurity(sequelize: Sequelize): void {
  Session.init(
    {
      id: { type: DataTypes.CHAR(36), primaryKey: true },
      kind: { type: DataTypes.ENUM('super_admin', 'user'), allowNull: false },
      subjectId: foreignKey(),
      tenantId: foreignKey(true),
      ip: { type: DataTypes.STRING(45), allowNull: false },
      userAgent: { type: DataTypes.STRING(200), allowNull: true },
      lastActivityAt: { type: DataTypes.DATE(3), allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      revokedAt: { type: DataTypes.DATE(3), allowNull: true },
      revokedReason: { type: DataTypes.STRING(30), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'sessions',
      updatedAt: false,
      indexes: [{ fields: ['kind', 'subject_id', 'revoked_at'] }],
    },
  )

  LoginAttempt.init(
    {
      id: primaryKey,
      kind: { type: DataTypes.ENUM('super_admin', 'user'), allowNull: false },
      tenantId: foreignKey(true),
      subjectId: foreignKey(true),
      identifier: { type: DataTypes.STRING(254), allowNull: false },
      ip: { type: DataTypes.STRING(45), allowNull: false },
      userAgent: { type: DataTypes.STRING(200), allowNull: true },
      success: { type: DataTypes.BOOLEAN, allowNull: false },
      counted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'login_attempts',
      updatedAt: false,
      indexes: [
        { fields: ['kind', 'subject_id', 'success', 'counted', 'created_at'] },
        { fields: ['ip', 'success', 'counted', 'created_at'] },
        { fields: ['created_at'] },
      ],
    },
  )

  SecurityBlock.init(
    {
      id: primaryKey,
      kind: { type: DataTypes.ENUM('ip', 'user'), allowNull: false },
      ip: { type: DataTypes.STRING(45), allowNull: true },
      subjectKind: { type: DataTypes.ENUM('super_admin', 'user'), allowNull: true },
      subjectId: foreignKey(true),
      label: { type: DataTypes.STRING(254), allowNull: false },
      reason: { type: DataTypes.STRING(200), allowNull: false },
      createdBy: foreignKey(true),
      releasedAt: { type: DataTypes.DATE(3), allowNull: true },
      releasedBy: foreignKey(true),
      // Única mientras el bloqueo está activo; null al liberarlo (MySQL admite varios null en un índice único).
      activeKey: { type: DataTypes.STRING(80), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'security_blocks',
      updatedAt: false,
      indexes: [
        { fields: ['kind', 'ip', 'released_at'] },
        { fields: ['kind', 'subject_kind', 'subject_id', 'released_at'] },
        { unique: true, fields: ['active_key'], name: 'uq_security_blocks_active_key' },
      ],
    },
  )

  AuditLog.init(
    {
      id: primaryKey,
      actorKind: { type: DataTypes.ENUM('super_admin', 'user', 'anonymous', 'system'), allowNull: false },
      actorId: foreignKey(true),
      actorLabel: { type: DataTypes.STRING(254), allowNull: true },
      tenantId: foreignKey(true),
      action: { type: DataTypes.STRING(80), allowNull: false },
      entityType: { type: DataTypes.STRING(60), allowNull: true },
      entityId: { type: DataTypes.STRING(40), allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      ip: { type: DataTypes.STRING(45), allowNull: true },
      userAgent: { type: DataTypes.STRING(200), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'audit_logs',
      updatedAt: false,
      indexes: [{ fields: ['created_at'] }, { fields: ['tenant_id', 'created_at'] }, { fields: ['action', 'created_at'] }, { fields: ['tenant_id', 'action', 'created_at'], name: 'ix_audit_tenant_action' }],
      hooks: {
        beforeUpdate: () => {
          throw new Error('La bitácora no se puede modificar')
        },
        beforeBulkUpdate: () => {
          throw new Error('La bitácora no se puede modificar')
        },
        beforeDestroy: () => {
          throw new Error('La bitácora no se puede borrar')
        },
        beforeBulkDestroy: () => {
          throw new Error('La bitácora no se puede borrar')
        },
      },
    },
  )
}
