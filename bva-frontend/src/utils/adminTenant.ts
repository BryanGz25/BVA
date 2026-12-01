/** Funciones puras del alta de empresas en el panel de super administrador (mismas reglas del servidor). */
import { adminLive } from '../content/es'

export type TenantFormValues = {
  name: string
  slug: string
  industry: string
  color: string
  ownerName: string
  ownerEmail: string
  ownerPassword: string
}

export type TenantFormErrors = Partial<Record<'name' | 'slug' | 'color' | 'owner', string>>

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const COLOR = /^#[0-9A-Fa-f]{6}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** «Café La Esquina» → «cafe-la-esquina». */
export const toSlug = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 63)
    .replace(/^-+|-+$/g, '')

export function validateTenantForm(v: TenantFormValues): TenantFormErrors {
  const errors: TenantFormErrors = {}
  const { errors: text } = adminLive.form
  if (!v.name.trim()) errors.name = text.name
  if (!SLUG.test(v.slug) || v.slug.length > 63) errors.slug = text.slug
  if (!COLOR.test(v.color)) errors.color = text.color
  const hasOwner = Boolean(v.ownerName.trim() || v.ownerEmail.trim() || v.ownerPassword)
  if (hasOwner && (!v.ownerName.trim() || !EMAIL.test(v.ownerEmail.trim()) || v.ownerPassword.length < 12)) errors.owner = text.owner
  return errors
}
