import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { config } from '../config/env.js'
import { Subscription, Tenant, User } from '../models/index.js'
import { recordConsents, type ConsentItem } from '../services/consents.js'
import { sendMail, appUrl } from '../services/mailer.js'
import { freeSlugFor } from '../services/platformTenant.js'
import { audited } from '../utils/audit.js'
import { notifyAutomation } from '../utils/automation.js'
import { assertCurrentLegal } from '../services/legalVersions.js'
import { HttpError } from '../utils/httpError.js'
import { validated } from '../middlewares/validateRequest.js'
import type { registrationSchema } from '../validators/registration.js'

/** Días de prueba gratuita de una empresa que se registra sola. */
export const TRIAL_DAYS = 7

/** Identificadores que nunca se entregan: rutas de la plataforma y la empresa de BVA. */
const RESERVED_SLUGS = new Set([
  'bva', 'admin', 'api', 'app', 'www', 'panel', 'ingresar', 'registro', 'recuperar', 'restablecer', 'soporte', 'support',
  'root', 'sistema', 'system', 'demo', 'test', 'mail', 'correo', 'static', 'assets', 'cuenta', 'account',
  config.agents.platformTenantSlug,
])

const isoDate = (date: Date) => date.toISOString().slice(0, 10)

/**
 * POST /api/tenants/register — alta pública de una empresa (RF-02).
 * { companyName, slug?, sector, fullName, email, password, termsAccepted, privacyAccepted,
 *   termsVersion, privacyVersion, marketingAccepted? }
 * Crea en una sola transacción la empresa (en prueba), su dueño, la suscripción de prueba de
 * TRIAL_DAYS días y la constancia de los consentimientos. No inicia sesión: el dueño ingresa después.
 */
export async function registerTenant(req: Request, res: Response): Promise<void> {
  const { termsVersion, privacyVersion, companyName, slug: requested, sector: industry, fullName, email: address, password, marketingAccepted } =
    validated<typeof registrationSchema>(res)
  if (requested && RESERVED_SLUGS.has(requested)) throw new HttpError(409, 'Ese identificador no está disponible')
  // Se guarda la versión que vio la persona; si ya no rige, se pide recargar.
  await assertCurrentLegal({ terms: termsVersion, privacy: privacyVersion })
  // Ya no se pide al registrarse: sale del nombre y solo se usa en la dirección de su página pública.
  const slug = requested ?? (await freeSlugFor(companyName, RESERVED_SLUGS))
  // Política de la contraseña: ValidationError → 400 en el manejador de errores.
  const passwordHash = await User.hashPassword(password)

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
      if (marketingAccepted !== undefined) consents.push({ document: 'marketing', version: privacyVersion, accepted: marketingAccepted })
      await recordConsents(req, { kind: 'user', id: owner.id, tenantId: tenant.id }, consents, transaction)
      return {
        result: { tenant, owner },
        entry: { action: 'tenant.register', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { slug, industry, termsVersion, privacyVersion } },
      }
    })
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new HttpError(409, requested ? 'Ese identificador ya está en uso' : 'No se pudo crear la cuenta; intente de nuevo')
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
      `Ingrese con su correo y su contraseña en ${appUrl}/ingresar`,
      '',
      'BVA Business Solutions',
    ].join('\n'),
  })
  res.status(201).json({
    tenant: { slug: tenant.slug, name: tenant.name, status: tenant.status, trialEndsAt },
    user: owner.toPublic(),
  })
}
