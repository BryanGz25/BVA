import { Op, UniqueConstraintError, type Transaction } from 'sequelize'
import {
  Agent, AgentRun, AgentRunAction, Dispatch, Driver, Lead, Receivable, Customer, SocialPost, SupplierInvoice, Tenant, Vehicle, WahaMessage,
} from '../models/index.js'
import type { AgentActionKind } from '../models/agentWork.js'
import { SOCIAL_NETWORKS } from '../models/social.js'
import { auditedAs } from '../utils/audit.js'
import type { AuditContext } from '../models/security.js'
import { HttpError } from '../utils/httpError.js'
import { entry, todayIn, type TenantActor } from '../utils/tenantData.js'
import { enabledModules } from './agentModules.js'
import { discardWritten, reportBlocks, reportName, storeGeneratedPdf } from './agentReports.js'
import { sendFromAgent, sendFromPanel } from './wahaChats.js'
import { trackFollowUp, type TrackedEntity } from './agentFollowUps.js'

type Json = Record<string, unknown>
const list = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : [])
const str = (value: unknown) => (value === null || value === undefined ? '' : String(value))

/** Qué acciones admite el resultado de cada agente. */
export const ACTIONS_OF: Readonly<Record<string, readonly AgentActionKind[]>> = Object.freeze({
  citas: ['whatsapp'],
  cobros: ['whatsapp'],
  ventas: ['whatsapp'],
  atencion: ['whatsapp'],
  redes: ['social_drafts'],
  multimedia: ['social_drafts'],
  reservas: ['social_drafts'],
  contable: ['report_file'],
  analista: ['report_file'],
  rrhh: ['report_file'],
  cumplimiento: ['report_file'],
  inventario: ['restock_file'],
  facturas: ['supplier_invoice'],
  logistica: ['assign_dispatches'],
})

/** Quién puede hacer cada acción: un WhatsApp lo manda también el colaborador; lo demás, owner o admin. */
const canDo = (actor: TenantActor, action: AgentActionKind) => (action === 'whatsapp' ? actor.canWrite : actor.canManage)

export type ActionRequest = { action: AgentActionKind; item?: string; phone?: string }
export type ActionResult = { action: AgentActionKind; itemKey: string; mode: 'sent' | 'link' | 'created' | 'updated'; url?: string; ref?: string | null; count?: number }

/** «8888 1234» o «+506 8888-1234» → «50688881234». Ocho dígitos se toman como de Costa Rica. */
export function waDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, '')
  if (/^\d{8}$/.test(digits)) return `506${digits}`
  return /^\d{9,15}$/.test(digits) ? digits : null
}

export const waLink = (digits: string, text: string) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`

/** La ejecución de la empresa, con el código de su agente. Solo se actúa sobre resultados aprobados o listos. */
export async function actionableRun(tenantId: string, runId: string): Promise<AgentRun & { agent?: { code: string } }> {
  const run = await AgentRun.findOne({ where: { tenantId, id: runId }, include: [{ model: Agent, as: 'agent', attributes: ['code'] }] })
  if (!run) throw new HttpError(404, 'Ejecución no encontrada')
  return run as AgentRun & { agent?: { code: string } }
}

function assertUsable(run: AgentRun): void {
  if (run.result === 'error' || !run.output) throw new HttpError(409, 'Esta ejecución no tiene un resultado para usar')
  if (run.result === 'revisar' && !run.approvedBy) throw new HttpError(409, 'Primero apruebe el resultado: quedó en revisión')
}

/* ───────────── WhatsApp ───────────── */

/** Destino y texto del mensaje n.º `item` según el agente. El teléfono sale de la base, no de la IA. */
async function whatsappTarget(code: string, output: Json, item: number, tenantId: string, phone?: string) {
  if (code === 'citas') {
    const row = list(output.mensajes)[item]
    return row
      ? { phone: str(row.telefono), text: str(row.mensaje), key: String(item), entity: { type: 'appointment', id: str(row.citaId), customerName: str(row.cliente) } as TrackedEntity }
      : null
  }
  if (code === 'cobros') {
    const row = list(output.recordatorios)[item]
    if (!row) return null
    const account = await Receivable.findOne({ where: { tenantId, id: str(row.cuentaId) }, include: [{ model: Customer, attributes: ['phone'] }] })
    const customer = (account as unknown as { Customer?: { phone: string | null } } | null)?.Customer
    return { phone: customer?.phone ?? '', text: str(row.mensaje), key: String(item), entity: { type: 'receivable', id: str(row.cuentaId), customerName: str(row.cliente) } as TrackedEntity }
  }
  if (code === 'ventas') {
    const row = list(output.seguimientos)[item]
    if (!row) return null
    const lead = await Lead.findOne({ where: { tenantId, id: str(row.prospectoId) }, attributes: ['id', 'phone', 'status'] })
    return { phone: lead?.phone ?? '', text: str(row.mensaje), key: String(item), lead, entity: { type: 'lead', id: str(row.prospectoId), customerName: str(row.nombre) } as TrackedEntity }
  }
  if (code === 'atencion') {
    // La conversación del panel no guarda el teléfono del cliente: lo indica quien responde.
    return { phone: phone ?? '', text: str(output.respuesta), key: '0' }
  }
  return null
}

async function sendWhatsapp(context: AuditContext, actor: TenantActor, run: AgentRun, code: string, body: ActionRequest): Promise<ActionResult> {
  const item = Number(body.item ?? 0)
  if (!Number.isInteger(item) || item < 0) throw new HttpError(400, 'Mensaje no válido')
  const target = await whatsappTarget(code, run.output as Json, item, actor.tenantId, body.phone)
  if (!target || !target.text.trim()) throw new HttpError(404, 'Ese mensaje no está en el resultado')
  const digits = waDigits(target.phone)
  if (!digits) throw new HttpError(422, 'Este cliente no tiene un teléfono válido registrado')
  const already = await AgentRunAction.findOne({ where: { runId: run.id, action: 'whatsapp', itemKey: target.key, mode: 'sent' } })
  if (already) throw new HttpError(409, 'Este mensaje ya se envió desde el panel')

  // Si el cliente ya le escribió a la empresa, se responde en ese chat desde el panel. Si no, o si el
  // número no está conectado, se abre WhatsApp con el texto listo (sin riesgo de bloqueo del número).
  const chatId = `${digits}@c.us`
  let mode: 'sent' | 'link' = 'link'
  if (await WahaMessage.findOne({ where: { tenantId: actor.tenantId, chatId }, attributes: ['id'] })) {
    try {
      await sendFromPanel(actor.tenantId, chatId, target.text, actor.userId)
      mode = 'sent'
    } catch (error) {
      if (!(error instanceof HttpError) || ![404, 409, 503].includes(error.status)) throw error
    }
  }
  const lead = 'lead' in target ? target.lead : null
  await auditedAs(context, async (transaction) => {
    await record(actor, run, 'whatsapp', target.key, mode, null, transaction)
    if ('entity' in target && target.entity?.id) await trackFollowUp(actor.tenantId, code, target.entity, chatId, new Date(), transaction)
    // Un seguimiento enviado deja al prospecto como «contactado» (si seguía como nuevo).
    if (lead && lead.status === 'new') await Lead.update({ status: 'contacted' }, { where: { id: lead.id, tenantId: actor.tenantId }, transaction })
    return { result: null, entry: entry(actor, 'agent_run.whatsapp', 'agent_run', run.id, { agent: code, item: target.key, mode }) }
  })
  return { action: 'whatsapp', itemKey: target.key, mode, ...(mode === 'link' ? { url: waLink(digits, target.text) } : {}) }
}

/**
 * Envío automático (horario del agente, con el interruptor de WhatsApp encendido): solo a clientes que
 * ya tienen chat con la empresa y desde su número conectado. A los demás no se les escribe solo: quedan
 * listos en el panel para que una persona los abra. Devuelve cuántos salieron.
 */
export async function autoSendWhatsapp(context: AuditContext, actor: TenantActor, run: AgentRun, code: string): Promise<number> {
  const output = run.output as Json
  const items = code === 'citas' ? list(output.mensajes) : code === 'cobros' ? list(output.recordatorios) : code === 'ventas' ? list(output.seguimientos) : []
  let sent = 0
  for (let item = 0; item < items.length; item++) {
    const target = await whatsappTarget(code, output, item, actor.tenantId)
    const digits = target && target.text.trim() ? waDigits(target.phone) : null
    if (!target || !digits) continue
    const chatId = `${digits}@c.us`
    if (!(await WahaMessage.findOne({ where: { tenantId: actor.tenantId, chatId }, attributes: ['id'] }))) continue
    if (await AgentRunAction.findOne({ where: { runId: run.id, action: 'whatsapp', itemKey: target.key } })) continue
    try {
      await sendFromAgent(actor.tenantId, chatId, target.text)
    } catch (error) {
      // Número desconectado o WhatsApp sin configurar: no se insiste; quedan para el panel.
      if (error instanceof HttpError) break
      throw error
    }
    const lead = 'lead' in target ? target.lead : null
    await auditedAs(context, async (transaction) => {
      await record(actor, run, 'whatsapp', target.key, 'sent', 'auto', transaction)
      if ('entity' in target && target.entity?.id) await trackFollowUp(actor.tenantId, code, target.entity, chatId, new Date(), transaction)
      if (lead && lead.status === 'new') await Lead.update({ status: 'contacted' }, { where: { id: lead.id, tenantId: actor.tenantId }, transaction })
      return { result: null, entry: entry(actor, 'agent_run.whatsapp', 'agent_run', run.id, { agent: code, item: target.key, mode: 'auto' }) }
    })
    sent++
  }
  return sent
}

/** Anota la acción; si ya estaba (otro clic, otra pestaña), no la repite. */
async function record(actor: TenantActor, run: AgentRun, action: AgentActionKind, itemKey: string, mode: string, ref: string | null, transaction: Transaction) {
  const existing = await AgentRunAction.findOne({ where: { runId: run.id, action, itemKey }, transaction })
  if (existing) {
    if (mode === 'sent' && existing.mode !== 'sent') await existing.update({ mode, ref }, { transaction })
    return existing
  }
  return AgentRunAction.create({ tenantId: actor.tenantId, runId: run.id, userId: actor.userId, action, itemKey, mode, ref }, { transaction })
}

/** Las acciones de una sola vez (borradores, reporte, factura, rutas) no se repiten. */
async function onlyOnce(run: AgentRun, action: AgentActionKind) {
  if (await AgentRunAction.findOne({ where: { runId: run.id, action, itemKey: 'all' } })) throw new HttpError(409, 'Esto ya se hizo con este resultado')
}

/* ───────────── Borradores de redes ───────────── */

type Draft = { network: (typeof SOCIAL_NETWORKS)[number]; title: string; body: string }
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const withTags = (text: string, tags: unknown) => {
  const words = (Array.isArray(tags) ? tags : []).map(str).filter(Boolean)
  return words.length ? `${text}\n\n${words.join(' ')}` : text
}

export function draftsOf(code: string, output: Json): Draft[] {
  const isNetwork = (value: string): value is Draft['network'] => (SOCIAL_NETWORKS as readonly string[]).includes(value)
  if (code === 'redes') {
    return list(output.publicaciones)
      .filter((p) => isNetwork(str(p.red)))
      .map((p) => ({ network: str(p.red) as Draft['network'], title: clip(str(p.texto).split('\n')[0] ?? '', 120), body: clip(withTags(str(p.texto), p.hashtags), 3000) }))
  }
  if (code === 'multimedia') {
    const text = [str(output.texto), str(output.llamadoAccion), output.guion ? `Guion:\n${str(output.guion)}` : ''].filter(Boolean).join('\n\n')
    return [{ network: 'instagram', title: clip(str(output.titulo), 120), body: clip(withTags(text, output.hashtags), 3000) }]
  }
  if (code === 'reservas') {
    return list(output.promociones).map((p) => ({ network: 'facebook', title: clip(str(p.titulo), 120), body: clip(`${str(p.detalle)}\n\nPara: ${str(p.publico)}`, 3000) }))
  }
  return []
}

/* ───────────── Rutas de despacho ───────────── */

async function assignDispatches(actor: TenantActor, output: Json, transaction: Transaction): Promise<number> {
  const [vehicles, drivers] = await Promise.all([
    Vehicle.findAll({ where: { tenantId: actor.tenantId }, transaction }),
    Driver.findAll({ where: { tenantId: actor.tenantId }, transaction }),
  ])
  const norm = (text: string) => text.trim().toLowerCase()
  let updated = 0
  for (const route of list(output.rutas)) {
    const vehicle = vehicles.find((v) => norm(v.plate) === norm(str(route.camion)))
    if (!vehicle) throw new HttpError(422, `El camión ${str(route.camion)} no está en su flota`)
    const driver = drivers.find((d) => norm(d.fullName) === norm(str(route.conductor))) ?? null
    const ids = list(route.despachos).map((id) => str(id))
    if (!ids.length) continue
    const [count] = await Dispatch.update(
      { vehicleId: vehicle.id, driverId: driver?.id ?? null, status: 'assigned' },
      { where: { tenantId: actor.tenantId, id: { [Op.in]: ids }, status: { [Op.in]: ['pending', 'assigned'] } }, transaction },
    )
    updated += count
  }
  return updated
}

/* ───────────── Despacho de acciones ───────────── */

/**
 * Hace una acción real con el resultado de una ejecución. Revisa rol, que el resultado esté listo o
 * aprobado, que la acción corresponda al agente y el módulo que necesita.
 */
export async function performAction(
  context: AuditContext, actor: TenantActor, runId: string, body: ActionRequest, options: { draftsInReview?: boolean } = {},
): Promise<ActionResult> {
  const run = await actionableRun(actor.tenantId, runId)
  const code = run.agent?.code ?? ''
  if (!(ACTIONS_OF[code] ?? []).includes(body.action)) throw new HttpError(400, 'Esa acción no corresponde a este agente')
  if (!canDo(actor, body.action)) throw new HttpError(403, 'Su rol no puede hacer esta acción')
  // El horario guarda como borradores también lo que quedó en revisión: un borrador no se publica solo.
  if (!(options.draftsInReview && body.action === 'social_drafts' && run.result === 'revisar' && run.output)) assertUsable(run)
  const output = run.output as Json

  if (body.action === 'whatsapp') return sendWhatsapp(context, actor, run, code, body)
  await onlyOnce(run, body.action)
  const modules = await enabledModules(actor.tenantId)

  if (body.action === 'social_drafts') {
    if (!modules.includes('campaigns')) throw new HttpError(403, 'Active el módulo de campañas para guardar borradores')
    const drafts = draftsOf(code, output)
    if (!drafts.length) throw new HttpError(422, 'El resultado no tiene publicaciones para guardar')
    await auditedAs(context, async (transaction) => {
      for (const draft of drafts) await SocialPost.create({ tenantId: actor.tenantId, createdBy: actor.userId, ...draft, status: 'draft' }, { transaction })
      await record(actor, run, 'social_drafts', 'all', 'created', String(drafts.length), transaction)
      return { result: null, entry: entry(actor, 'agent_run.social_drafts', 'agent_run', run.id, { agent: code, drafts: drafts.length }) }
    })
    return { action: body.action, itemKey: 'all', mode: 'created', count: drafts.length }
  }

  if (body.action === 'report_file' || body.action === 'restock_file') {
    const tenant = await Tenant.findByPk(actor.tenantId, { attributes: ['name', 'timezone'] })
    const date = todayIn(tenant?.timezone ?? 'America/Costa_Rica')
    const blocks = reportBlocks(code, output, { company: tenant?.name ?? '', date, runId: String(run.id) })
    if (!blocks) throw new HttpError(400, 'Este agente no guarda reportes')
    const written: string[] = []
    try {
      const file = await auditedAs(context, async (transaction) => {
        const stored = await storeGeneratedPdf(actor.tenantId, actor.userId, reportName(code, date), blocks, transaction, written)
        await record(actor, run, body.action, 'all', 'created', String(stored.id), transaction)
        return { result: stored, entry: entry(actor, 'agent_run.report_file', 'file', stored.id, { agent: code, run: String(run.id) }) }
      })
      return { action: body.action, itemKey: 'all', mode: 'created', ref: String(file.id) }
    } catch (error) {
      await discardWritten(actor.tenantId, written)
      throw error
    }
  }

  if (body.action === 'supplier_invoice') {
    if (output.esFactura !== true) throw new HttpError(422, 'El agente no reconoció una factura en ese correo')
    const supplier = output.proveedor as Json | undefined
    try {
      const invoice = await auditedAs(context, async (transaction) => {
        const created = await SupplierInvoice.create(
          {
            tenantId: actor.tenantId, runId: run.id, createdBy: actor.userId,
            supplier: clip(str(supplier?.nombre) || 'Proveedor sin nombre', 200),
            supplierId: str(supplier?.identificacion).slice(0, 40) || null,
            number: str(output.numero).slice(0, 60) || null,
            haciendaKey: str(output.clave).slice(0, 60) || null,
            issuedOn: /^\d{4}-\d{2}-\d{2}$/.test(str(output.fecha)) ? str(output.fecha) : null,
            currency: (str(output.moneda) || 'CRC').slice(0, 3).toUpperCase(),
            subtotal: Number(output.subtotal ?? 0).toFixed(2),
            tax: Number(output.impuesto ?? 0).toFixed(2),
            total: Number(output.total ?? 0).toFixed(2),
            lines: list(output.lineas).map((l) => ({ descripcion: str(l.descripcion), cantidad: Number(l.cantidad), precioUnitario: Number(l.precioUnitario), total: Number(l.total) })),
          },
          { transaction },
        )
        await record(actor, run, 'supplier_invoice', 'all', 'created', String(created.id), transaction)
        return { result: created, entry: entry(actor, 'supplier_invoice.create', 'supplier_invoice', created.id, { agent: code, run: String(run.id) }) }
      })
      return { action: body.action, itemKey: 'all', mode: 'created', ref: String(invoice.id) }
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw new HttpError(409, 'Esa factura (misma clave de Hacienda) ya está registrada')
      throw error
    }
  }

  if (body.action === 'assign_dispatches') {
    if (!modules.includes('commerce')) throw new HttpError(403, 'Active el módulo de comercio para asignar despachos')
    const count = await auditedAs(context, async (transaction) => {
      const updated = await assignDispatches(actor, output, transaction)
      await record(actor, run, 'assign_dispatches', 'all', 'updated', String(updated), transaction)
      return { result: updated, entry: entry(actor, 'agent_run.assign_dispatches', 'agent_run', run.id, { agent: code, dispatches: updated }) }
    })
    return { action: body.action, itemKey: 'all', mode: 'updated', count }
  }

  throw new HttpError(400, 'Acción no válida')
}

/** Acciones ya hechas con una ejecución (para marcar en el panel lo enviado o creado). */
export async function actionsOfRun(tenantId: string, runId: string) {
  const rows = await AgentRunAction.findAll({ where: { tenantId, runId }, order: [['id', 'ASC']] })
  return rows.map((row) => row.toPublic())
}
