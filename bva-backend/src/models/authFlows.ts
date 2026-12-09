import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Pasos intermedios del ingreso (antes de abrir sesión) ───────────── */

export const CHALLENGE_PURPOSES = ['admin_totp', 'admin_setup', 'google_choose', 'google_code'] as const
export type ChallengePurpose = (typeof CHALLENGE_PURPOSES)[number]

/**
 * Paso intermedio del ingreso: la contraseña ya se validó (o el inicio con Google) y falta un segundo
 * factor. No abre sesión. Solo se guarda el SHA-256 del token de la cookie y, si hay código por
 * correo, su hash: quien lea la base no puede completar el ingreso. Es de un solo uso y vence.
 */
export class LoginChallenge extends Model<InferAttributes<LoginChallenge>, InferCreationAttributes<LoginChallenge>> {
  declare id: CreationOptional<Id>
  declare tokenHash: string
  declare purpose: ChallengePurpose
  declare subjectKind: 'super_admin' | 'user' | null
  declare subjectId: Id | null
  declare tenantId: Id | null
  /** Hash del código de 6 dígitos enviado por correo (solo en los pasos de correo). */
  declare codeHash: string | null
  /** Datos del paso en JSON, sin secretos en claro (p. ej. las empresas a elegir, el `sub` de Google). */
  declare data: CreationOptional<string | null>
  declare attempts: CreationOptional<number>
  declare resends: CreationOptional<number>
  declare lastSentAt: CreationOptional<Date | null>
  declare expiresAt: Date
  declare usedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
}

export function initLoginChallenges(sequelize: Sequelize): void {
  LoginChallenge.init(
    {
      id: primaryKey,
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      purpose: { type: DataTypes.ENUM(...CHALLENGE_PURPOSES), allowNull: false },
      subjectKind: { type: DataTypes.ENUM('super_admin', 'user'), allowNull: true },
      subjectId: foreignKey(true),
      tenantId: foreignKey(true),
      codeHash: { type: DataTypes.CHAR(64), allowNull: true },
      data: { type: DataTypes.TEXT, allowNull: true },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      resends: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      lastSentAt: { type: DataTypes.DATE(3), allowNull: true },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'login_challenges', updatedAt: false },
  )
}

/* ───────────── Inicio con Google: el estado de cada intento (anti-CSRF y PKCE) ───────────── */

/**
 * Un intento de «Continuar con Google». La cookie del navegador lleva un identificador aleatorio; la
 * base guarda su hash, el hash del `state`, y el verificador PKCE y el `nonce` cifrados. Cada flujo
 * sirve una sola vez y vence a los 10 minutos.
 */
export class OauthFlow extends Model<InferAttributes<OauthFlow>, InferCreationAttributes<OauthFlow>> {
  declare id: CreationOptional<Id>
  declare cookieHash: string
  declare stateHash: string
  declare codeVerifierSealed: string
  declare nonceSealed: string
  declare expiresAt: Date
  declare usedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
}

export function initOauthFlows(sequelize: Sequelize): void {
  OauthFlow.init(
    {
      id: primaryKey,
      cookieHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      stateHash: { type: DataTypes.CHAR(64), allowNull: false },
      codeVerifierSealed: { type: DataTypes.TEXT, allowNull: false },
      nonceSealed: { type: DataTypes.TEXT, allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'oauth_flows', updatedAt: false },
  )
}

/* ───────────── Códigos de recuperación del super administrador ───────────── */

/** Un código de recuperación (solo su SHA-256). Se marca como usado al consumirse. */
export class MfaRecoveryCode extends Model<InferAttributes<MfaRecoveryCode>, InferCreationAttributes<MfaRecoveryCode>> {
  declare id: CreationOptional<Id>
  declare superAdminId: Id
  declare codeHash: string
  declare usedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
}

export function initMfaRecoveryCodes(sequelize: Sequelize): void {
  MfaRecoveryCode.init(
    {
      id: primaryKey,
      superAdminId: foreignKey(),
      codeHash: { type: DataTypes.CHAR(64), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'mfa_recovery_codes',
      updatedAt: false,
      indexes: [{ unique: true, fields: ['super_admin_id', 'code_hash'], name: 'uq_mfa_recovery_code' }],
    },
  )
}
