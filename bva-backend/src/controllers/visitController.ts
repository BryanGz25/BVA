import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { PageVisit, Tenant } from '../models/index.js'
import { validated } from '../middlewares/validateRequest.js'
import { isPrivatePath, type visitSchema } from '../validators/analytics.js'
import { todayIn } from '../utils/tenantData.js'
import { logger } from '../utils/logger.js'

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i
const TENANT_SITE = /^\/sitio\/([a-z0-9-]{3,80})(\/|$)/

type VisitKey = { day: string; site: string; path: string }

/** Suma 1 a la fila del día; si no existe la crea. Si dos visitas la crean a la vez, la segunda suma. */
async function countVisit(where: VisitKey, tenantId: string | number | null): Promise<void> {
  if ((await PageVisit.count({ where })) > 0) {
    await PageVisit.increment('views', { by: 1, where })
    return
  }
  try {
    await PageVisit.create({ ...where, tenantId, views: 1 })
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) throw error
    await PageVisit.increment('views', { by: 1, where })
  }
}

/**
 * POST /api/visits { path } — suma una visita a una página pública. Sin cookies ni IP: solo el
 * conteo del día. Los robots, las zonas privadas y las empresas que no existen no cuentan.
 * Siempre responde 204, para no dar pistas de qué empresas existen.
 */
export async function recordVisit(req: Request, res: Response): Promise<void> {
  const { path } = validated<typeof visitSchema>(res)
  res.status(204).end()
  if (isPrivatePath(path) || BOT.test(req.get('user-agent') ?? '')) return

  try {
    const slug = TENANT_SITE.exec(path)?.[1]
    const tenant = slug ? await Tenant.findActiveBySlug(slug) : null
    if (slug && !tenant) return
    const where = { day: todayIn('America/Costa_Rica'), site: tenant ? tenant.slug : 'bva', path }
    await countVisit(where, tenant?.id ?? null)
  } catch (error) {
    logger.warn('No se pudo contar la visita', { error: error instanceof Error ? error.message : String(error) })
  }
}
