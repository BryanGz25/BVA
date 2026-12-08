import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import type { Id } from '../models/shared.js'
import { connectionQr, connectionView, disconnect, releaseSession, setPurpose, setWhatsappService, startConnection } from '../services/whatsappConnection.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { entry, tenantActor } from '../utils/tenantData.js'
import { defined, validated } from '../middlewares/validateRequest.js'
import type { adminWhatsappSchema, wahaPurposeSchema } from '../validators/whatsapp.js'

/*
 * Conexión del número de WhatsApp de una empresa. La empresa (dueño o administrador) la maneja
 * desde /panel y BVA desde /admin, por ejemplo al conectar el número de un cliente en persona.
 * El QR se pide cada vez y no se guarda.
 */

const record = (req: Request, tenantId: Id, action: string, metadata?: unknown) =>
  audited(req, async () => ({ result: null, entry: { action, tenantId, entityType: 'waha_session', entityId: tenantId, metadata } }))

const sendQr = async (tenantId: Id, res: Response) => {
  res.set('Cache-Control', 'no-store')
  res.json({ qr: await connectionQr(tenantId) })
}

/* ── Panel de la empresa ── */

export async function getConnection(req: Request, res: Response): Promise<void> {
  res.json({ connection: await connectionView(tenantActor(req).tenantId) })
}

export async function postConnect(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  await startConnection(tenantId)
  await record(req, tenantId, 'whatsapp.connect')
  res.json({ connection: await connectionView(tenantId) })
}

export const getQr = (req: Request, res: Response) => sendQr(tenantActor(req).tenantId, res)

export async function postDisconnect(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  await disconnect(tenantId)
  await record(req, tenantId, 'whatsapp.disconnect')
  res.json({ connection: await connectionView(tenantId) })
}

export async function patchConnection(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { purpose } = validated<typeof wahaPurposeSchema>(res)
  await audited(req, async (transaction) => {
    const before = await setPurpose(actor.tenantId, purpose, transaction)
    return { result: null, entry: entry(actor, 'whatsapp.purpose', 'waha_session', actor.tenantId, { before, after: purpose }) }
  })
  res.json({ connection: await connectionView(actor.tenantId) })
}

/* ── /admin: BVA activa el servicio y puede conectar el número por la empresa ── */

async function tenantOf(req: Request): Promise<Id> {
  const tenant = await Tenant.findByPk(String(req.params.id))
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  return tenant.id
}

export async function adminGetWhatsapp(req: Request, res: Response): Promise<void> {
  res.json({ connection: await connectionView(await tenantOf(req)) })
}

export async function adminPutWhatsapp(req: Request, res: Response): Promise<void> {
  const tenantId = await tenantOf(req)
  const changes = defined(validated<typeof adminWhatsappSchema>(res))
  const { row, before } = await audited(req, async (transaction) => {
    const result = await setWhatsappService(tenantId, changes, transaction)
    return { result, entry: { action: 'whatsapp.service', tenantId, entityType: 'waha_session', entityId: tenantId, metadata: { before: result.before, after: changes } } }
  })
  if (before.enabled && !row.enabled) await releaseSession(row.session)
  res.json({ connection: await connectionView(tenantId) })
}

export async function adminConnect(req: Request, res: Response): Promise<void> {
  const tenantId = await tenantOf(req)
  await startConnection(tenantId)
  await record(req, tenantId, 'whatsapp.connect')
  res.json({ connection: await connectionView(tenantId) })
}

export const adminGetQr = async (req: Request, res: Response) => sendQr(await tenantOf(req), res)

export async function adminDisconnect(req: Request, res: Response): Promise<void> {
  const tenantId = await tenantOf(req)
  await disconnect(tenantId)
  await record(req, tenantId, 'whatsapp.disconnect')
  res.json({ connection: await connectionView(tenantId) })
}
