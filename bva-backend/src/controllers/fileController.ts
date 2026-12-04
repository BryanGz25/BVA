import { createHash } from 'node:crypto'
import type { Request, Response } from 'express'
import { StoredFile, Tenant, User } from '../models/index.js'
import { AuditLog } from '../models/security.js'
import {
  TENANT_MAX_BYTES, TENANT_MAX_FILES, newStoredName, readContent, removeContent, safeName, saveContent,
} from '../services/fileStorage.js'
import { findOwned } from '../services/ownedRecords.js'
import { auditContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { auditedWrite, entry, paged, tenantActor } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { pageSchema } from '../validators/common.js'
import type { uploadSchema } from '../validators/files.js'

const view = (file: StoredFile) => ({
  id: file.id,
  name: file.originalName,
  mimeType: file.mimeType,
  sizeBytes: file.sizeBytes,
  uploadedBy: (file as unknown as { uploader?: { fullName: string } | null }).uploader?.fullName ?? null,
  createdAt: file.createdAt,
})

/** GET /api/files?page= — archivos de la empresa (el auditor ve la lista, no descarga). */
export async function listFiles(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { limit, offset, page } = validatedQuery<typeof pageSchema>(res)
  const { rows, count } = await StoredFile.findAndCountAll({
    where: { tenantId: actor.tenantId },
    include: [{ model: User, as: 'uploader', attributes: ['fullName'] }],
    order: [['id', 'DESC']],
    limit,
    offset,
  })
  res.json(paged(rows.map(view), count, page, limit))
}

/** POST /api/files { name, contentBase64 } — PDF, PNG, JPG o XML de hasta 2 MB. */
export async function uploadFile(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { name, contentBase64: { data, kind } } = validated<typeof uploadSchema>(res)
  const storedName = newStoredName(kind)
  let written = false
  try {
    const file = await auditedWrite(req, async (transaction) => {
      // Con la fila de la empresa bloqueada, dos subidas a la vez no se saltan el cupo.
      await Tenant.findByPk(actor.tenantId, { transaction, lock: transaction.LOCK.UPDATE })
      const where = { tenantId: actor.tenantId }
      const used = Number((await StoredFile.sum('sizeBytes', { where, transaction })) ?? 0)
      if (used + data.length > TENANT_MAX_BYTES || (await StoredFile.count({ where, transaction })) >= TENANT_MAX_FILES) {
        throw new HttpError(409, 'Su empresa llegó al cupo de archivos; elimine algunos')
      }
      await saveContent(actor.tenantId, storedName, data)
      written = true
      const created = await StoredFile.create(
        {
          tenantId: actor.tenantId, uploadedBy: actor.userId, originalName: safeName(name, kind), storedName,
          mimeType: kind.mime, sizeBytes: data.length, sha256: createHash('sha256').update(data).digest('hex'),
        },
        { transaction },
      )
      return { result: created, entry: entry(actor, 'file.upload', 'file', created.id, { mimeType: kind.mime, sizeBytes: data.length }) }
    })
    res.status(201).json({ file: view(file) })
  } catch (error) {
    if (written) await removeContent(actor.tenantId, storedName)
    throw error
  }
}

/** GET /api/files/:id/download — siempre como descarga y solo de la empresa de la sesión. */
export async function downloadFile(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const file = await findOwned(StoredFile, actor.tenantId, req.params.id, 'Archivo')
  const data = await readContent(actor.tenantId, file.storedName)
  await AuditLog.record(auditContext(req), entry(actor, 'file.download', 'file', file.id))
  res.attachment(file.originalName)
  res.type(file.mimeType)
  res.send(data)
}

/** DELETE /api/files/:id — dueño o administrador. */
export async function deleteFile(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const file = await findOwned(StoredFile, actor.tenantId, req.params.id, 'Archivo')
  await auditedWrite(req, async (transaction) => {
    await file.destroy({ transaction })
    return { result: null, entry: entry(actor, 'file.delete', 'file', file.id, { name: file.originalName }) }
  })
  // La ficha ya no existe: si el disco falla, queda registrado para limpiarlo a mano.
  await removeContent(actor.tenantId, file.storedName).catch((error: unknown) => {
    logger.error('no se pudo borrar un archivo del disco', { fileId: String(file.id), error })
  })
  res.status(204).end()
}
