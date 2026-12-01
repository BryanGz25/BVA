import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/* ───────────── Archivos y facturas de las empresas ───────────── */

/** Ficha de un archivo. El contenido vive en disco, fuera del código y del sitio web (FILES_DIR). */
export class StoredFile extends Model<InferAttributes<StoredFile>, InferCreationAttributes<StoredFile>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare uploadedBy: Id
  /** Nombre que puso la persona: solo se muestra, nunca se usa como ruta. */
  declare originalName: string
  /** Nombre en disco, generado por el servidor. */
  declare storedName: string
  declare mimeType: string
  declare sizeBytes: number
  declare sha256: string
  declare createdAt: CreationOptional<Date>
}

export function initFiles(sequelize: Sequelize): void {
  StoredFile.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      uploadedBy: foreignKey(),
      originalName: { type: DataTypes.STRING(150), allowNull: false },
      storedName: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      mimeType: { type: DataTypes.STRING(60), allowNull: false },
      sizeBytes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      sha256: { type: DataTypes.CHAR(64), allowNull: false },
      createdAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'stored_files', updatedAt: false, indexes: [{ fields: ['tenant_id', 'id'], name: 'ix_files_tenant' }] },
  )
}
