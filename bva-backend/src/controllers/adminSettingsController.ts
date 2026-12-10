import type { Request, Response } from 'express'
import { validated } from '../middlewares/validateRequest.js'
import { clearSetting, readSetting, saveSetting, settingsView } from '../services/platformSettings.js'
import { audited } from '../utils/audit.js'
import type { decorSettingsSchema, pricingSchema, supportSettingsSchema } from '../validators/settings.js'

/** GET /api/admin/settings — precios y soporte, con sus valores por defecto. */
export async function getSettings(_req: Request, res: Response): Promise<void> {
  res.json({ settings: await settingsView() })
}

/** PUT /api/admin/settings/pricing — nuevos precios del sitio (sin IVA). */
export async function savePricing(req: Request, res: Response): Promise<void> {
  const pricing = validated<typeof pricingSchema>(res)
  await audited(req, async (transaction) => {
    const before = await readSetting('pricing', transaction)
    const saved = await saveSetting('pricing', pricing, req.user!.id, transaction)
    return { result: saved, entry: { action: 'settings.pricing', entityType: 'platform_setting', entityId: null, metadata: { before, after: saved } } }
  })
  res.json({ settings: await settingsView() })
}

/** DELETE /api/admin/settings/pricing — vuelve a los precios del código. */
export async function resetPricing(req: Request, res: Response): Promise<void> {
  await audited(req, async (transaction) => {
    const before = await readSetting('pricing', transaction)
    await clearSetting('pricing', transaction)
    return { result: null, entry: { action: 'settings.pricing_reset', entityType: 'platform_setting', entityId: null, metadata: { before } } }
  })
  res.json({ settings: await settingsView() })
}

/** PUT /api/admin/settings/support — plazo de respuesta y correo de avisos. */
export async function saveSupportSettings(req: Request, res: Response): Promise<void> {
  const support = validated<typeof supportSettingsSchema>(res)
  await audited(req, async (transaction) => {
    const before = await readSetting('support', transaction)
    const saved = await saveSetting('support', support, req.user!.id, transaction)
    return { result: saved, entry: { action: 'settings.support', entityType: 'platform_setting', entityId: null, metadata: { before, after: saved } } }
  })
  res.json({ settings: await settingsView() })
}

/** PUT /api/admin/settings/decor — decoración de temporada del sitio de BVA. */
export async function saveDecorSettings(req: Request, res: Response): Promise<void> {
  const decor = validated<typeof decorSettingsSchema>(res)
  await audited(req, async (transaction) => {
    const before = await readSetting('decor', transaction)
    const saved = await saveSetting('decor', decor, req.user!.id, transaction)
    return { result: saved, entry: { action: 'settings.decor', entityType: 'platform_setting', entityId: null, metadata: { before, after: saved } } }
  })
  res.json({ settings: await settingsView() })
}

/** GET /api/public/decor — la decoración de temporada que eligió BVA para su sitio. */
export async function publicDecor(_req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'public, max-age=300')
  res.json({ decor: await readSetting('decor') })
}

/** GET /api/public/pricing — los precios vigentes para el sitio (sin IVA). Sin datos privados. */
export async function publicPricing(_req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'public, max-age=60')
  res.json({ pricing: await readSetting('pricing') })
}
