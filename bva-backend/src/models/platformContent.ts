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

/* ───────────── Facturas recibidas en el buzón de BVA (n8n) ───────────── */

export const INVOICE_FORMATS = ['xml', 'pdf'] as const
export const RECEIVED_INVOICE_STATUSES = ['pending', 'reviewed', 'discarded'] as const
export type ReceivedInvoiceStatus = (typeof RECEIVED_INVOICE_STATUSES)[number]

/**
 * Factura que n8n leyó del buzón de BVA (XML de Hacienda o texto de un PDF). Es de BVA, no de una
 * empresa cliente: la revisa el super administrador. `eventId` es único: un aviso repetido de n8n
 * no crea otra fila. En un PDF los campos quedan en null hasta revisarlo y se guarda su texto.
 */
export class ReceivedInvoice extends Model<InferAttributes<ReceivedInvoice>, InferCreationAttributes<ReceivedInvoice>> {
  declare id: CreationOptional<Id>
  declare eventId: string
  declare format: (typeof INVOICE_FORMATS)[number]
  declare issuer: string | null
  declare taxId: string | null
  declare number: string | null
  declare issuedAt: string | null
  declare total: string | null
  declare currency: string | null
  declare text: string | null
  declare status: CreationOptional<ReceivedInvoiceStatus>
  declare receivedAt: Date
  declare reviewedBy: CreationOptional<Id | null>
  declare reviewedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export function initPlatformContent(sequelize: Sequelize): void {
  ReceivedInvoice.init(
    {
      id: primaryKey,
      eventId: { type: DataTypes.STRING(64), allowNull: false },
      format: { type: DataTypes.ENUM(...INVOICE_FORMATS), allowNull: false },
      issuer: { type: DataTypes.STRING(200), allowNull: true },
      taxId: { type: DataTypes.STRING(20), allowNull: true },
      number: { type: DataTypes.STRING(50), allowNull: true },
      // Tal como viene en el documento (fecha con zona horaria de Hacienda).
      issuedAt: { type: DataTypes.STRING(40), allowNull: true },
      total: { type: DataTypes.DECIMAL(20, 5), allowNull: true },
      currency: { type: DataTypes.CHAR(3), allowNull: true },
      text: { type: DataTypes.TEXT, allowNull: true },
      status: { type: DataTypes.ENUM(...RECEIVED_INVOICE_STATUSES), allowNull: false, defaultValue: 'pending' },
      receivedAt: { type: DataTypes.DATE(3), allowNull: false },
      reviewedBy: foreignKey(true),
      reviewedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'received_invoices',
      indexes: [
        { unique: true, fields: ['event_id'], name: 'uq_received_invoices_event' },
        { fields: ['status', 'id'], name: 'ix_received_invoices_status' },
      ],
    },
  )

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
