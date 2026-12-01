import { getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { TenantRole, TenantUser, UserArea } from './tenantPanelService'

/** Cuenta: registro de empresa, contraseña, perfil, consentimientos y gestión del equipo. */
const withCookie = { credentials: 'include' as const }

export type Sector = 'services' | 'health' | 'tourism' | 'ecommerce' | 'other'

export type RegisterRequest = {
  companyName: string
  slug: string
  sector: Sector
  fullName: string
  email: string
  password: string
  termsAccepted: boolean
  privacyAccepted: boolean
  marketingAccepted: boolean
  termsVersion: string
  privacyVersion: string
}

export type RegisterReply = { tenant: { slug: string; name: string; status: string; trialEndsAt: string } }

export type ConsentView = {
  id: number | string
  document: 'terms' | 'privacy' | 'marketing' | 'cookies'
  version: string
  accepted: boolean
  createdAt: string
}

export type MemberChanges = { fullName?: string; role?: TenantRole; status?: 'active' | 'disabled'; area?: UserArea | null }

export async function registerTenant(input: RegisterRequest): Promise<RegisterReply> {
  return (await postJson(`${API_URL}/tenants/register`, input, { timeoutMs: 20000 })) as RegisterReply
}

export async function forgotPassword(tenantSlug: string, email: string): Promise<void> {
  await postJson(`${API_URL}/auth/forgot`, { tenantSlug, email })
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await postJson(`${API_URL}/auth/reset`, { token, password })
}

export async function updateProfile(fullName: string): Promise<TenantUser> {
  return ((await patchJson(`${API_URL}/auth/me`, { fullName }, withCookie)) as { user: TenantUser }).user
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await postJson(`${API_URL}/auth/password`, { currentPassword, newPassword }, withCookie)
}

export const fetchMyConsents = async (signal?: AbortSignal) =>
  (await getJson<{ items: ConsentView[] }>(`${API_URL}/account/consents`, { ...withCookie, signal })).items

export async function updateTeamUser(id: TenantUser['id'], changes: MemberChanges): Promise<void> {
  await patchJson(`${API_URL}/users/${encodeURIComponent(String(id))}`, changes, withCookie)
}

export async function sendTeamReset(id: TenantUser['id']): Promise<void> {
  await postJson(`${API_URL}/users/${encodeURIComponent(String(id))}/reset-password`, {}, withCookie)
}
