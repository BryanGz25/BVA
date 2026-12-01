import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { SocialPost, User } from '../models/index.js'
import { SOCIAL_NETWORKS, SOCIAL_STATUSES } from '../models/social.js'
import { findOwned } from '../services/ownedRecords.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite, entry, listParams, paged, rangeWhere, searchWhere, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { bodyOf, dateValue, oneOf, optionalText, optionalUrl, text, type Body } from '../utils/validate.js'

const EDITABLE_BY_AUTHOR: readonly string[] = ['draft', 'rejected']

const include = [{ model: User, as: 'author', attributes: ['fullName'] }]
const view = (p: SocialPost) => ({
  id: p.id,
  network: p.network,
  title: p.title,
  body: p.body,
  mediaUrl: p.mediaUrl ?? null,
  status: p.status,
  scheduledFor: p.scheduledFor ?? null,
  reviewNote: p.reviewNote ?? null,
  author: (p as unknown as { author?: { fullName: string } | null }).author?.fullName ?? null,
  createdBy: String(p.createdBy),
})

function readContent(body: Body, creating: boolean) {
  const data: Partial<Pick<SocialPost, 'network' | 'title' | 'body' | 'mediaUrl'>> = {}
  if (creating || body.network !== undefined) data.network = oneOf(body.network, SOCIAL_NETWORKS, 'Red social')
  if (creating || body.title !== undefined) data.title = text(body.title, 'Título', 120)
  if (creating || body.body !== undefined) data.body = text(body.body, 'Texto', 3000)
  if (body.mediaUrl !== undefined) data.mediaUrl = optionalUrl(body.mediaUrl, 'Imagen o video', { httpsOnly: true }) ?? null
  return data
}

/** El colaborador solo ve y toca sus propias publicaciones: las ajenas responden 404. */
async function findPost(actor: TenantActor, id: unknown): Promise<SocialPost> {
  const post = await findOwned(SocialPost, actor.tenantId, id, 'Publicación', { include })
  if (!actor.canManage && String(post.createdBy) !== actor.userId) throw new HttpError(404, 'Publicación: no encontrado')
  return post
}

/** GET /api/social-posts?status=&from=&to=&q= — con fechas, es el calendario (por fecha programada). */
export async function listSocialPosts(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, SOCIAL_STATUSES)
  const calendar = Boolean(p.from || p.to)
  const { rows, count } = await SocialPost.findAndCountAll({
    where: {
      [Op.and]: [
        { tenantId: actor.tenantId },
        actor.canManage ? {} : { createdBy: actor.userId },
        p.status ? { status: p.status } : {},
        rangeWhere('scheduledFor', p.from, p.to),
        searchWhere(p.q, ['title', 'body']),
      ],
    },
    include,
    order: calendar ? [['scheduledFor', 'ASC'], ['id', 'ASC']] : [['id', 'DESC']],
    limit: p.limit,
    offset: p.offset,
  })
  res.json(paged(rows.map(view), count, p.page, p.limit))
}

/** POST /api/social-posts { network, title, body, mediaUrl? } — nace como borrador. */
export async function createSocialPost(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = readContent(bodyOf(req), true)
  const post = await auditedWrite(req, async (transaction) => {
    const created = await SocialPost.create(
      { ...data, network: data.network!, title: data.title!, body: data.body!, tenantId: actor.tenantId, createdBy: actor.userId },
      { transaction },
    )
    return { result: created, entry: entry(actor, 'social_post.create', 'social_post', created.id, { network: created.network }) }
  })
  await post.reload({ include })
  res.status(201).json({ post: view(post) })
}

/** PATCH /api/social-posts/:id — cambiar el contenido devuelve la publicación a borrador. */
export async function updateSocialPost(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = readContent(bodyOf(req), false)
  if (Object.keys(data).length === 0) throw new HttpError(400, 'No hay cambios que guardar')
  const post = await findPost(actor, req.params.id)
  if (!actor.canManage && !EDITABLE_BY_AUTHOR.includes(post.status)) {
    throw new HttpError(409, 'Solo puede editar borradores o publicaciones rechazadas')
  }
  await auditedWrite(req, async (transaction) => {
    // Lo aprobado es el texto que se revisó: si cambia, hay que aprobarlo de nuevo.
    await post.update({ ...data, status: 'draft', approvedBy: null, approvedAt: null, scheduledFor: null }, { transaction })
    return { result: post, entry: entry(actor, 'social_post.update', 'social_post', post.id, { fields: Object.keys(data) }) }
  })
  res.json({ post: view(post) })
}

/** Cambio de estado condicionado al estado leído: dos decisiones a la vez no se pisan. */
async function transition(req: Request, actor: TenantActor, post: SocialPost, changes: Partial<SocialPost['dataValues']>, action: string): Promise<void> {
  await auditedWrite(req, async (transaction) => {
    const [affected] = await SocialPost.update(changes, { where: { id: post.id, tenantId: actor.tenantId, status: post.status }, transaction })
    if (affected !== 1) throw new HttpError(409, 'Otra persona cambió esta publicación; recargue e intente de nuevo')
    return { result: null, entry: entry(actor, action, 'social_post', post.id, { from: post.status, to: changes.status }) }
  })
  await post.reload({ include })
}

/** POST /api/social-posts/:id/submit — enviar a aprobación. */
export async function submitSocialPost(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const post = await findPost(actor, req.params.id)
  if (!EDITABLE_BY_AUTHOR.includes(post.status)) throw new HttpError(409, 'Solo se envían borradores o publicaciones rechazadas')
  await transition(req, actor, post, { status: 'in_review', reviewNote: null }, 'social_post.submit')
  res.json({ post: view(post) })
}

/**
 * POST /api/social-posts/:id/approve { decision?: approve | reject, scheduledFor?, note? }
 * Dueño o administrador: aprobar (y programar o reprogramar) o rechazar.
 */
export async function reviewSocialPost(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const decision = body.decision === undefined ? 'approve' : oneOf(body.decision, ['approve', 'reject'] as const, 'Decisión')
  const note = optionalText(body.note, 'Nota', 500) ?? null
  const scheduledFor = body.scheduledFor === undefined || body.scheduledFor === null || body.scheduledFor === '' ? null : dateValue(body.scheduledFor, 'Programar para')
  if (scheduledFor && scheduledFor.getTime() <= Date.now()) throw new HttpError(400, 'Programar para: elija una fecha futura')
  const post = await findPost(actor, req.params.id)
  if (decision === 'reject') {
    if (post.status === 'rejected') throw new HttpError(409, 'La publicación ya está rechazada')
    await transition(req, actor, post, { status: 'rejected', reviewNote: note, scheduledFor: null, approvedBy: null, approvedAt: null }, 'social_post.reject')
  } else {
    if (post.status === 'rejected') throw new HttpError(409, 'Una publicación rechazada debe corregirse antes de aprobarla')
    await transition(
      req, actor, post,
      { status: 'approved', reviewNote: note, scheduledFor: scheduledFor ?? post.scheduledFor ?? null, approvedBy: actor.userId, approvedAt: new Date() },
      'social_post.approve',
    )
  }
  res.json({ post: view(post) })
}

/** DELETE /api/social-posts/:id — dueño o administrador. */
export async function deleteSocialPost(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const post = await findPost(actor, req.params.id)
  await auditedWrite(req, async (transaction) => {
    await post.destroy({ transaction })
    return { result: null, entry: entry(actor, 'social_post.delete', 'social_post', post.id, { title: post.title, status: post.status }) }
  })
  res.status(204).end()
}
