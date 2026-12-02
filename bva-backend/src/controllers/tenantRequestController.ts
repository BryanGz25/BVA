import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { ClientRequest, REQUEST_STATUSES } from '../models/platform.js'
import { RequestAssignment, TenantRequestNote, User } from '../models/index.js'
import { audited } from '../utils/audit.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, idParam, oneOf, text } from '../utils/validate.js'

/** Roles que atienden solicitudes: también son los únicos que se pueden asignar. */
const HANDLER_ROLES = ['owner', 'admin', 'agent'] as const

/**
 * La solicitud solo se busca dentro de la empresa de la sesión: una de otra empresa responde 404
 * igual que una que no existe (sin IDOR ni pistas de que existe).
 */
async function findOwnRequest(tenantId: string, idValue: unknown): Promise<ClientRequest> {
  const request = await ClientRequest.findOne({ where: { id: idParam(idValue, 'Solicitud'), tenantId } })
  if (!request) throw new HttpError(404, 'Solicitud no encontrada')
  return request
}

const noteView = (note: TenantRequestNote) => {
  const author = (note as unknown as { author?: User | null }).author
  return { id: String(note.id), body: note.body, author: author?.fullName ?? null, createdAt: note.createdAt }
}

/** Detalle de seguimiento: estado, responsable y notas internas (más recientes al final). */
async function followUp(request: ClientRequest) {
  const [assignment, notes] = await Promise.all([
    RequestAssignment.findOne({ where: { tenantId: request.tenantId!, requestId: request.id } }),
    TenantRequestNote.findAll({
      where: { tenantId: request.tenantId!, requestId: request.id },
      include: [{ model: User, as: 'author', attributes: ['fullName'] }],
      order: [['id', 'ASC']],
      limit: 200,
    }),
  ])
  return {
    request: { id: String(request.id), status: request.status, assignedTo: assignment ? String(assignment.userId) : null },
    notes: notes.map(noteView),
  }
}

/** Guarda con bitácora; si dos personas asignan a la vez, el índice único hace fallar a la segunda (409). */
async function saveChanges(req: Request, work: Parameters<typeof audited<null>>[1]): Promise<void> {
  try {
    await audited(req, work)
  } catch (error) {
    if ((error as { name?: string }).name === 'SequelizeUniqueConstraintError') throw new HttpError(409, 'Otra persona cambió esta solicitud; recargue e intente de nuevo')
    throw error
  }
}

/** GET /api/tenant/requests/:id — estado, responsable y notas internas de una solicitud de la empresa. */
export async function getRequestFollowUp(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  res.json(await followUp(await findOwnRequest(user.tenantId, req.params.id)))
}

/** GET /api/tenant/assignees — personas activas de la empresa que pueden atender solicitudes. */
export async function listAssignees(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const users = await User.findAll({
    where: { tenantId: user.tenantId, status: 'active', role: { [Op.in]: [...HANDLER_ROLES] } },
    attributes: ['id', 'fullName', 'role'],
    order: [['fullName', 'ASC']],
    limit: 200,
  })
  res.json({ items: users.map((u) => ({ id: String(u.id), fullName: u.fullName, role: u.role })) })
}

/**
 * PATCH /api/tenant/requests/:id  { status?, assignedTo?: idDeUsuario | null }
 * Cambia el estado o el responsable. El responsable debe ser una persona activa de la misma empresa.
 */
export async function updateTenantRequest(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const request = await findOwnRequest(user.tenantId, req.params.id)
  const body = bodyOf(req)
  const status = body.status === undefined ? undefined : oneOf(body.status, REQUEST_STATUSES, 'Estado')
  let assignee: string | null | undefined
  if (body.assignedTo === null) assignee = null
  else if (body.assignedTo !== undefined) {
    assignee = idParam(String(body.assignedTo), 'Responsable')
    const target = await User.findOne({ where: { id: assignee, tenantId: user.tenantId, status: 'active', role: { [Op.in]: [...HANDLER_ROLES] } } })
    if (!target) throw new HttpError(404, 'Responsable no encontrado')
  }
  if (status === undefined && assignee === undefined) throw new HttpError(400, 'No hay cambios que guardar')

  const previous = await RequestAssignment.findOne({ where: { tenantId: user.tenantId, requestId: request.id } })
  const before = { status: request.status, assignedTo: previous ? String(previous.userId) : null }
  await saveChanges(req, async (transaction) => {
    if (status !== undefined) await request.update({ status }, { transaction })
    if (assignee === null && previous) await previous.destroy({ transaction })
    else if (assignee && previous) await previous.update({ userId: assignee, assignedBy: user.id }, { transaction })
    else if (assignee) await RequestAssignment.create({ tenantId: user.tenantId, requestId: request.id, userId: assignee, assignedBy: user.id }, { transaction })
    return {
      result: null,
      entry: {
        action: 'tenant.request.update',
        tenantId: user.tenantId,
        entityType: 'client_request',
        entityId: request.id,
        metadata: { before, changes: { ...(status !== undefined ? { status } : {}), ...(assignee !== undefined ? { assignedTo: assignee } : {}) } },
      },
    }
  })
  res.json(await followUp(request))
}

/** POST /api/tenant/requests/:id/notes  { body } — nota interna de la empresa (no la ve el cliente ni BVA en su CRM). */
export async function addTenantRequestNote(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const request = await findOwnRequest(user.tenantId, req.params.id)
  const body = text(bodyOf(req).body, 'Nota', 2000)
  const note = await audited(req, async (transaction) => {
    const created = await TenantRequestNote.create({ tenantId: user.tenantId, requestId: request.id, authorId: user.id, body }, { transaction })
    return {
      result: created,
      entry: { action: 'tenant.request.note.add', tenantId: user.tenantId, entityType: 'client_request', entityId: request.id, metadata: { noteId: created.id } },
    }
  })
  const author = await User.findOne({ where: { id: user.id, tenantId: user.tenantId }, attributes: ['fullName'] })
  res.status(201).json({ note: { id: String(note.id), body: note.body, author: author?.fullName ?? null, createdAt: note.createdAt } })
}
