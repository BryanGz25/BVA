import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import { Tenant } from '../models/Tenant.js'
import { AuditLog } from '../models/security.js'
import { auditContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { financeReport } from '../services/financeReport.js'
import { sendMail, smtpConfigured, verifySmtp } from '../services/mailer.js'
import { renderMail } from '../services/mailTemplates.js'
import { systemStatus } from '../services/systemStatus.js'

const MAX_ROWS = 5000

/** GET /api/admin/finance — MRR y bajas de 12 meses, cuentas por cobrar por antigüedad y pagos por confirmar. */
export async function finance(_req: Request, res: Response): Promise<void> {
  const [subscriptions, pending] = await Promise.all([
    Subscription.findAll({ limit: MAX_ROWS }),
    SubscriptionPayment.findAll({ where: { status: 'pending' }, limit: MAX_ROWS }),
  ])
  const report = financeReport(subscriptions, pending)
  const ids = [...new Set(report.flatMap((c) => c.overdue.map((o) => String(o.tenantId))))]
  const names = new Map((await Tenant.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['id', 'name'] })).map((t) => [String(t.id), t.name]))
  res.json({
    currencies: report.map((c) => ({ ...c, overdue: c.overdue.map((o) => ({ ...o, tenantName: names.get(String(o.tenantId)) ?? null })) })),
  })
}

/** GET /api/admin/system — qué está configurado y responde (sin secretos). */
export async function system(_req: Request, res: Response): Promise<void> {
  res.json(await systemStatus())
}

/** POST /api/admin/system/smtp-test — conecta con el SMTP y se envía un correo de prueba a quien lo pide. */
export async function smtpTest(req: Request, res: Response): Promise<void> {
  if (!smtpConfigured()) throw new HttpError(409, 'No hay servidor de correo configurado (SMTP_HOST, SMTP_USER, SMTP_PASS y MAIL_FROM).')
  try {
    await verifySmtp()
  } catch (error) {
    await AuditLog.record(auditContext(req), { action: 'system.smtp_test', metadata: { ok: false } })
    throw new HttpError(502, `El servidor de correo rechazó la conexión: ${(error as Error).message.slice(0, 160)}`)
  }
  const mail = renderMail({
    title: 'Correo de prueba',
    paragraphs: ['Si lee esto, el correo del panel de BVA funciona: la conexión y el usuario del servidor SMTP son correctos.'],
  })
  const sent = await sendMail({ to: req.user!.label, subject: 'Prueba de correo del panel de BVA', text: mail.text, html: mail.html })
  await AuditLog.record(auditContext(req), { action: 'system.smtp_test', metadata: { ok: sent } })
  if (!sent) throw new HttpError(502, 'La conexión funcionó, pero el correo no se pudo enviar. Revise MAIL_FROM.')
  res.json({ ok: true, to: req.user!.label })
}
