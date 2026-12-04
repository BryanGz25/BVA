import type { Request, Response } from 'express'
import { PlatformNote, SuperAdmin, Tenant } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite, paged } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { newNoteSchema, noteChangesSchema, noteListSchema } from '../validators/platformNotes.js'

const include = [
  { model: Tenant, attributes: ['name'] },
  { model: SuperAdmin, as: 'author', attributes: ['fullName'] },
]

function noteView(note: PlatformNote) {
  const related = note as unknown as { Tenant?: { name: string } | null; author?: { fullName: string } | null }
  return {
    id: note.id,
    tenantId: note.tenantId,
    tenant: related.Tenant?.name ?? null,
    author: related.author?.fullName ?? null,
    body: note.body,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  }
}

/** GET /api/platform/notes?tenantId=&page= — notas internas de BVA sobre sus clientes. */
export async function listPlatformNotes(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, tenantId } = validatedQuery<typeof noteListSchema>(res)
  const { rows, count } = await PlatformNote.findAndCountAll({
    where: tenantId ? { tenantId } : {},
    include,
    order: [['id', 'DESC']],
    limit,
    offset,
  })
  res.json(paged(rows.map(noteView), count, page, limit))
}

/** POST /api/platform/notes { tenantId, body } */
export async function createPlatformNote(req: Request, res: Response): Promise<void> {
  const { tenantId, body } = validated<typeof newNoteSchema>(res)
  if (!(await Tenant.findByPk(tenantId))) throw new HttpError(404, 'Empresa no encontrada')
  const note = await auditedWrite(req, async (transaction) => {
    const created = await PlatformNote.create({ tenantId, authorId: req.user!.id, body }, { transaction })
    return { result: created, entry: { action: 'platform.note.create', tenantId, entityType: 'platform_note', entityId: created.id } }
  })
  await note.reload({ include })
  res.status(201).json({ note: noteView(note) })
}

/** PATCH /api/platform/notes/:id { body } */
export async function updatePlatformNote(req: Request, res: Response): Promise<void> {
  const { body } = validated<typeof noteChangesSchema>(res)
  const note = await PlatformNote.findByPk(String(req.params.id))
  if (!note) throw new HttpError(404, 'Nota no encontrada')
  await auditedWrite(req, async (transaction) => {
    await note.update({ body }, { transaction })
    return { result: note, entry: { action: 'platform.note.update', tenantId: note.tenantId, entityType: 'platform_note', entityId: note.id } }
  })
  await note.reload({ include })
  res.json({ note: noteView(note) })
}
