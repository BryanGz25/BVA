import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { ClientRequest, REQUEST_STATUSES, REQUEST_TYPES, RequestNote } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { withTenantNames } from '../utils/names.js'
import { escapeLike } from '../utils/sanitize.js'
import { bodyOf, idParam, oneOf, pageParams, queryText, text } from '../utils/validate.js'

async function findRequest(idValue: unknown): Promise<ClientRequest> {
  const request = await ClientRequest.findByPk(idParam(idValue, 'Solicitud'))
  if (!request) throw new HttpError(404, 'Solicitud no encontrada')
  return request
}

/** GET /api/admin/requests?type=&status=&tenantId=&q=&page= — bandeja de solicitudes (CRM). */
export async function listRequests(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const type = queryText(req.query.type, 10)
  const status = queryText(req.query.status, 12)
  const tenantId = queryText(req.query.tenantId, 18)
  const q = queryText(req.query.q)
  const where: WhereOptions = {
    ...(type ? { type: oneOf(type, REQUEST_TYPES, 'Tipo') } : {}),
    ...(status ? { status: oneOf(status, REQUEST_STATUSES, 'Estado') } : {}),
    ...(tenantId ? { tenantId: idParam(tenantId, 'Empresa') } : {}),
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
  const body = bodyOf(req)
  const changes: Partial<Pick<ClientRequest, 'status' | 'assignedTo'>> = {}
  if (body.status !== undefined) changes.status = oneOf(body.status, REQUEST_STATUSES, 'Estado')
  if (body.assignedTo !== undefined) {
    if (body.assignedTo === null) changes.assignedTo = null
    else {
      const adminId = idParam(String(body.assignedTo), 'Responsable')
      const admin = await SuperAdmin.findByPk(adminId)
      if (!admin || admin.status !== 'active') throw new HttpError(404, 'Responsable no encontrado')
      changes.assignedTo = adminId
    }
  }
  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No hay cambios que guardar')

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
  const body = text(bodyOf(req).body, 'Nota', 2000)
  const note = await audited(req, async (transaction) => {
    const created = await RequestNote.create({ requestId: request.id, authorId: req.user!.id, body }, { transaction })
    return { result: created, entry: { action: 'request.note.add', tenantId: request.tenantId, entityType: 'client_request', entityId: request.id, metadata: { noteId: created.id } } }
  })
  res.status(201).json({ note })
}
