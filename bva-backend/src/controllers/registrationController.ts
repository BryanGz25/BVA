import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { config } from '../config/env.js'
import { Subscription, Tenant, User, ValidationError } from '../models/index.js'
import { TENANT_INDUSTRIES } from '../models/Tenant.js'
import { recordConsents, type ConsentItem } from '../services/consents.js'
import { sendMail, appUrl } from '../services/mailer.js'
import { audited } from '../utils/audit.js'
import { notifyAutomation } from '../utils/automation.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, email, oneOf, text } from '../utils/validate.js'

/** Días de prueba gratuita de una empresa que se registra sola. */
export const TRIAL_DAYS = 14

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
/** Identificadores que nunca se entregan: rutas de la plataforma y la empresa de BVA. */
const RESERVED_SLUGS = new Set([
  'bva', 'admin', 'api', 'app', 'www', 'panel', 'ingresar', 'registro', 'recuperar', 'restablecer', 'soporte', 'support',
  'root', 'sistema', 'system', 'demo', 'test', 'mail', 'correo', 'static', 'assets', 'cuenta', 'account',
  config.agents.platformTenantSlug,
])

/** Versión de un documento legal: texto corto con letras, números, punto, guion o guion bajo. */
function legalVersion(value: unknown, label: string): string {
  const version = text(value, label, 40)
  if (!/^[\w.-]+$/.test(version)) throw new HttpError(400, `${label}: formato no válido`)
  return version
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10)

/**
 * POST /api/tenants/register — alta pública de una empresa (RF-02).
 * { companyName, slug, sector, fullName, email, password, termsAccepted, privacyAccepted,
 *   termsVersion, privacyVersion, marketingAccepted? }
 * Crea en una sola transacción la empresa (en prueba), su dueño, la suscripción de prueba de
 * 14 días y la constancia de los consentimientos. No inicia sesión: el dueño ingresa después.
 */
export async function registerTenant(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  if (body.termsAccepted !== true || body.privacyAccepted !== true) {
    throw new HttpError(400, 'Para crear la cuenta debe aceptar los términos y la política de privacidad')
  }
  const termsVersion = legalVersion(body.termsVersion, 'Versión de los términos')
  const privacyVersion = legalVersion(body.privacyVersion, 'Versión de la política')
  const companyName = text(body.companyName, 'Nombre de la empresa', 150, 2)
  const slug = text(body.slug, 'Identificador', 63, 3).toLowerCase()
  if (!SLUG.test(slug)) throw new HttpError(400, 'Identificador: use minúsculas, números y guiones')
  if (RESERVED_SLUGS.has(slug)) throw new HttpError(409, 'Ese identificador no está disponible')
  const industry = oneOf(body.sector, TENANT_INDUSTRIES, 'Sector')
  const fullName = text(body.fullName, 'Nombre', 120, 2)
  const address = email(body.email)
  const marketing = body.marketingAccepted === true

  let passwordHash: string
  try {
    passwordHash = await User.hashPassword(body.password)
  } catch (error) {
    if (error instanceof ValidationError) throw new HttpError(400, error.message)
    throw error
  }

  const start = new Date()
  const trialEnds = new Date(start.getTime() + TRIAL_DAYS * 86_400_000)
  let created: { tenant: Tenant; owner: User }
  try {
    created = await audited(req, async (transaction) => {
      const tenant = await Tenant.create({ slug, name: companyName, industry, status: 'trial' }, { transaction })
      const owner = await User.create(
        { tenantId: tenant.id, email: address, passwordHash, fullName, role: 'owner', status: 'active' },
        { transaction },
      )
      await Subscription.create(
        { tenantId: tenant.id, plan: 'starter', status: 'trialing', price: '0.00', currentPeriodStart: isoDate(start), currentPeriodEnd: isoDate(trialEnds) },
        { transaction },
      )
      const consents: ConsentItem[] = [
        { document: 'terms', version: termsVersion, accepted: true },
        { document: 'privacy', version: privacyVersion, accepted: true },
      ]
      if (body.marketingAccepted !== undefined) consents.push({ document: 'marketing', version: privacyVersion, accepted: marketing })
      await recordConsents(req, { kind: 'user', id: owner.id, tenantId: tenant.id }, consents, transaction)
      return {
        result: { tenant, owner },
        entry: { action: 'tenant.register', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { slug, industry, termsVersion, privacyVersion } },
      }
    })
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new HttpError(409, 'Ese identificador ya está en uso')
    if (error instanceof ValidationError || (error as { name?: string }).name === 'SequelizeValidationError') {
      throw new HttpError(400, 'Revise los datos del formulario')
    }
    throw error
  }

  const { tenant, owner } = created
  const trialEndsAt = isoDate(trialEnds)
  void notifyAutomation('tenant.registered', {
    tenantId: tenant.id, tenantName: tenant.name, slug, sector: industry, ownerName: owner.fullName, ownerEmail: owner.email, trialEndsAt,
  })
  void sendMail({
    to: owner.email,
    subject: 'Bienvenida a BVA Business Solutions',
    text: [
      `Hola, ${owner.fullName}:`,
      '',
      `Su empresa ${tenant.name} ya está registrada. Tiene ${TRIAL_DAYS} días de prueba, hasta el ${trialEndsAt}.`,
      `Ingrese con el identificador «${slug}» y su correo en ${appUrl}/ingresar`,
      '',
      'BVA Business Solutions',
    ].join('\n'),
  })
  res.status(201).json({
    tenant: { slug: tenant.slug, name: tenant.name, status: tenant.status, trialEndsAt },
    user: owner.toPublic(),
  })
}
