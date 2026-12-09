import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { ClientRequest, RequestNote } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { withTenantNames } from '../utils/names.js'
import { escapeLike } from '../utils/sanitize.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { requestChangesSchema, requestListSchema, requestNoteSchema } from '../validators/supportRequests.js'

/**
 * Solo lo que le piden a BVA: su formulario (sin empresa) y la empresa de plataforma. Lo que los
 * clientes le piden a cada empresa desde su página es información de esa empresa y solo la ve ella.
 */
export async function bvaRequestsWhere(): Promise<WhereOptions> {
  const platform = await Tenant.findOne({ where: { isPlatform: true }, attributes: ['id'] })
  return platform ? { tenantId: { [Op.or]: [null, platform.id] } } : { tenantId: null }
}

async function findRequest(id: unknown): Promise<ClientRequest> {
  const request = await ClientRequest.findOne({ where: { id: String(id), ...(await bvaRequestsWhere()) } })
  if (!request) throw new HttpError(404, 'Solicitud no encontrada')
  return request
}

/** GET /api/admin/requests?type=&status=&q=&page= — bandeja de solicitudes hechas a BVA. */
export async function listRequests(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, type, status, q } = validatedQuery<typeof requestListSchema>(res)
  const where: WhereOptions = {
    ...(await bvaRequestsWhere()),
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(q
      ? { [Op.or]: [{ name: { [Op.like]: `%${escapeLike(q)}%` } }, { email: { [Op.like]: `%${escapeLike(q)}%` } }] }
      : {}),
  }
  const { rows, count } = await ClientRequest.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: await withTenantNames(rows), total: count, page, limit })
}

/** GET /api/admin/requests/:id — la solicitud con sus notas. */
export async function getRequest(req: Request, res: Response): Promise<void> {
  const request = await findRequest(req.params.id)
  const notes = await RequestNote.findAll({ where: { requestId: request.id }, order: [['id', 'ASC']] })
  res.json({ request, notes })
}

/** PATCH /api/admin/requests/:id  { status?, assignedTo? } */
export async function updateRequest(req: Request, res: Response): Promise<void> {
  const request = await findRequest(req.params.id)
  const changes = defined(validated<typeof requestChangesSchema>(res))
  if (changes.assignedTo) {
    const admin = await SuperAdmin.findByPk(changes.assignedTo)
    if (!admin || admin.status !== 'active') throw new HttpError(404, 'Responsable no encontrado')
  }

  const before = { status: request.status, assignedTo: request.assignedTo }
  const updated = await audited(req, async (transaction) => {
    await request.update(changes, { transaction })
    return { result: request, entry: { action: 'request.update', tenantId: request.tenantId, entityType: 'client_request', entityId: request.id, metadata: { before, changes } } }
  })
  res.json({ request: updated })
}

/** POST /api/admin/requests/:id/notes  { body } — nota interna de seguimiento. */
export async function addNote(req: Request, res: Response): Promise<void> {
  const request = await findRequest(req.params.id)
  const { body } = validated<typeof requestNoteSchema>(res)
  const note = await audited(req, async (transaction) => {
    const created = await RequestNote.create({ requestId: request.id, authorId: req.user!.id, body }, { transaction })
    return { result: created, entry: { action: 'request.note.add', tenantId: request.tenantId, entityType: 'client_request', entityId: request.id, metadata: { noteId: created.id } } }
  })
  res.status(201).json({ note })
}
