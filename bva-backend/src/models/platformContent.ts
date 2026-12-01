import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Notas internas de BVA sobre cada empresa ───────────── */

/** Seguimiento comercial de BVA. Solo lo ve el super administrador, nunca la empresa. */
export class PlatformNote extends Model<InferAttributes<PlatformNote>, InferCreationAttributes<PlatformNote>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** null en datos de ejemplo. */
  declare authorId: CreationOptional<Id | null>
  declare body: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/* ───────────── Documentos legales publicados ───────────── */

export const LEGAL_DOCUMENT_KEYS = ['terminos', 'privacidad', 'cookies'] as const
export type LegalDocumentKey = (typeof LEGAL_DOCUMENT_KEYS)[number]

/**
 * Cada publicación es una versión nueva e inmutable: así se puede probar qué texto aceptó cada
 * persona. La vigente es la más reciente de cada documento.
 */
export class LegalDocument extends Model<InferAttributes<LegalDocument>, InferCreationAttributes<LegalDocument>> {
  declare id: CreationOptional<Id>
  declare document: LegalDocumentKey
  declare version: string
  declare title: string
  declare body: string
  declare publishedBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>

  static latest(document: LegalDocumentKey): Promise<LegalDocument | null> {
    return LegalDocument.findOne({ where: { document }, order: [['id', 'DESC']] })
  }
}

export function initPlatformContent(sequelize: Sequelize): void {
  PlatformNote.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      authorId: foreignKey(true),
      body: { type: DataTypes.STRING(2000), allowNull: false },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'platform_notes', indexes: [{ fields: ['tenant_id', 'id'], name: 'ix_platform_notes_tenant' }] },
  )

  LegalDocument.init(
    {
      id: primaryKey,
      document: { type: DataTypes.ENUM(...LEGAL_DOCUMENT_KEYS), allowNull: false },
      version: { type: DataTypes.STRING(40), allowNull: false, validate: { is: /^[\w.-]+$/ } },
      title: { type: DataTypes.STRING(150), allowNull: false },
      body: { type: DataTypes.TEXT('medium'), allowNull: false },
      publishedBy: foreignKey(true),
      createdAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'legal_documents',
      updatedAt: false,
      indexes: [{ unique: true, fields: ['document', 'version'], name: 'uq_legal_document_version' }],
    },
  )
}
