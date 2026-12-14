import type { Request, Response } from 'express'
import { SupplierInvoice } from '../models/index.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import { actionsOfRun, performAction } from '../services/agentActions.js'
import { parseHaciendaXml } from '../services/haciendaXml.js'
import { audited, auditContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { entry, tenantActor } from '../utils/tenantData.js'
import type { runActionSchema, supplierInvoiceListSchema, supplierInvoiceReviewSchema, supplierXmlSchema } from '../validators/agentRuns.js'

/*
 * Lo que la empresa hace con el resultado de un agente (enviar el WhatsApp, guardar borradores o el
 * reporte, registrar la factura, asignar las rutas) y las facturas de proveedores registradas.
 */

/** POST /api/agent-runs/:id/actions { action, item?, phone? } */
export async function postRunAction(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = validated<typeof runActionSchema>(res)
  const result = await performAction(auditContext(req), actor, String(req.params.id), body)
  res.status(201).json({ result, actions: await actionsOfRun(actor.tenantId, String(req.params.id)) })
}

/** GET /api/agent-runs/:id/actions — lo ya hecho con esa ejecución. */
export async function getRunActions(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  res.json({ actions: await actionsOfRun(actor.tenantId, String(req.params.id)) })
}

/** GET /api/supplier-invoices?status= — facturas de proveedores registradas por el agente. */
export async function listSupplierInvoices(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { status } = validatedQuery<typeof supplierInvoiceListSchema>(res)
  const rows = await SupplierInvoice.findAll({
    where: { tenantId: actor.tenantId, ...(status ? { status } : {}) },
    order: [['id', 'DESC']],
    limit: 100,
  })
  res.json({ invoices: rows.map((row) => row.toPublic()) })
}

/** PATCH /api/supplier-invoices/:id { status } — owner o admin la aprueban o rechazan. */
export async function reviewSupplierInvoice(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { status } = validated<typeof supplierInvoiceReviewSchema>(res)
  const invoice = await SupplierInvoice.findOne({ where: { tenantId: actor.tenantId, id: String(req.params.id) } })
  if (!invoice) throw new HttpError(404, 'Factura no encontrada')
  if (invoice.status !== 'pending') throw new HttpError(409, 'Esta factura ya fue revisada')
  await audited(req, async (transaction) => {
    await invoice.update({ status, reviewedBy: actor.userId, reviewedAt: new Date() }, { transaction })
    return { result: null, entry: entry(actor, `supplier_invoice.${status}`, 'supplier_invoice', invoice.id) }
  })
  res.json({ invoice: invoice.toPublic() })
}

/** POST /api/supplier-invoices/xml { xml } — factura electrónica de un proveedor (XML de Hacienda). */
export async function uploadSupplierXml(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { xml } = validated<typeof supplierXmlSchema>(res)
  const parsed = parseHaciendaXml(xml)
  if (!parsed) throw new HttpError(422, 'No es una factura electrónica de Hacienda que se pueda leer (falta la clave, el emisor o el resumen).')
  if (await SupplierInvoice.findOne({ where: { tenantId: actor.tenantId, haciendaKey: parsed.key }, attributes: ['id'] })) {
    throw new HttpError(409, 'Esta factura ya estaba registrada')
  }
  const invoice = await audited(req, async (transaction) => {
    const row = await SupplierInvoice.create(
      {
        tenantId: actor.tenantId, runId: null, createdBy: actor.userId, supplier: parsed.supplier, supplierId: parsed.supplierId, number: parsed.number,
        haciendaKey: parsed.key, issuedOn: parsed.issuedOn, currency: parsed.currency, subtotal: parsed.subtotal.toFixed(2), tax: parsed.tax.toFixed(2),
        total: parsed.total.toFixed(2), lines: parsed.lines,
      },
      { transaction },
    )
    return { result: row, entry: entry(actor, 'supplier_invoice.xml', 'supplier_invoice', row.id, { supplier: parsed.supplier, total: parsed.total }) }
  })
  res.status(201).json({ invoice: invoice.toPublic() })
}
