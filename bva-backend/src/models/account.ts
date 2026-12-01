import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Recuperación de contraseña ───────────── */

/**
 * Enlace para restablecer la contraseña (RF-04). Solo se guarda el SHA-256 del token: quien lea
 * la base no puede usarlo. Es de un solo uso (usedAt) y vence a los 30 minutos.
 */
export class PasswordResetToken extends Model<InferAttributes<PasswordResetToken>, InferCreationAttributes<PasswordResetToken>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare userId: Id
  /** SHA-256 en hexadecimal del token que viaja en el enlace. */
  declare tokenHash: string
  declare expiresAt: Date
  declare usedAt: CreationOptional<Date | null>
  /** Quién lo pidió: el propio usuario (forgot) o un owner/admin del equipo. */
  declare requestedBy: CreationOptional<Id | null>
  declare ip: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
}

/* ───────────── Consentimientos ───────────── */

export const CONSENT_DOCUMENTS = ['terms', 'privacy', 'marketing', 'cookies'] as const
export type ConsentDocument = (typeof CONSENT_DOCUMENTS)[number]
/** A quién pertenece: un usuario de empresa o quien envió el formulario público (solicitud). */
export const CONSENT_SUBJECTS = ['user', 'client_request'] as const
export type ConsentSubject = (typeof CONSENT_SUBJECTS)[number]

/**
 * Constancia de un consentimiento versionado (RF-09, Ley 8968): qué documento, qué versión, si lo
 * aceptó, desde qué IP y cuándo. Solo se agrega: retirar un consentimiento es otra fila con accepted = false.
 */
export class Consent extends Model<InferAttributes<Consent>, InferCreationAttributes<Consent>> {
  declare id: CreationOptional<Id>
  declare subjectKind: ConsentSubject
  declare subjectId: Id
  /** Empresa a la que se dio el consentimiento; null = a BVA (formulario de la web de BVA). */
  declare tenantId: CreationOptional<Id | null>
  declare document: ConsentDocument
  declare version: string
  declare accepted: boolean
  declare ip: CreationOptional<string | null>
  declare userAgent: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>

  toPublic() {
    return {
      id: this.id,
      subjectKind: this.subjectKind,
      subjectId: this.subjectId,
      document: this.document,
      version: this.version,
      accepted: this.accepted,
      createdAt: this.createdAt,
    }
  }
}

export function initAccount(sequelize: Sequelize): void {
  PasswordResetToken.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      userId: foreignKey(),
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      requestedBy: foreignKey(true),
      ip: { type: DataTypes.STRING(45), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'password_reset_tokens',
      updatedAt: false,
      indexes: [{ fields: ['user_id', 'created_at'], name: 'ix_reset_user_created' }],
    },
  )

  Consent.init(
    {
      id: primaryKey,
      subjectKind: { type: DataTypes.ENUM(...CONSENT_SUBJECTS), allowNull: false },
      subjectId: foreignKey(),
      tenantId: foreignKey(true),
      document: { type: DataTypes.ENUM(...CONSENT_DOCUMENTS), allowNull: false },
      version: { type: DataTypes.STRING(40), allowNull: false, validate: { is: /^[\w.-]+$/ } },
      accepted: { type: DataTypes.BOOLEAN, allowNull: false },
      ip: { type: DataTypes.STRING(45), allowNull: true },
      userAgent: { type: DataTypes.STRING(200), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'consents',
      updatedAt: false,
      indexes: [
        { fields: ['subject_kind', 'subject_id'], name: 'ix_consents_subject' },
        { fields: ['tenant_id', 'created_at'], name: 'ix_consents_tenant' },
      ],
    },
  )
}
