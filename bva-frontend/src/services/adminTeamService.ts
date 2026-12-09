import { deleteJson, getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { AdminRole } from './authService'

/** Equipo de BVA, contraseña propia y segundo factor del super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`

export type TeamMember = {
  id: string | number
  email: string
  fullName: string
  adminRole: AdminRole
  twoFactor: boolean
  status: 'active' | 'disabled'
  lastLoginAt: string | null
  createdAt: string
}
export type NewTeamMember = { email: string; fullName: string; adminRole: AdminRole; password: string }

const memberUrl = (id: TeamMember['id']) => `${base}/team/${encodeURIComponent(String(id))}`

export const fetchTeam = (signal?: AbortSignal) => getJson<{ items: TeamMember[] }>(`${base}/team`, { ...withCookie, signal })
export const createTeamMember = (input: NewTeamMember) => postJson(`${base}/team`, input, withCookie)
export const updateTeamMember = (id: TeamMember['id'], changes: Partial<Pick<TeamMember, 'adminRole' | 'status'>>) => patchJson(memberUrl(id), changes, withCookie)
export const resetTeamMemberTwoFactor = (id: TeamMember['id']) => deleteJson(`${memberUrl(id)}/2fa`, withCookie)

export const changeAdminPassword = (currentPassword: string, newPassword: string) =>
  postJson(`${base}/auth/password`, { currentPassword, newPassword }, withCookie)
export const startTwoFactor = async () => (await postJson(`${base}/auth/2fa/setup`, {}, withCookie)) as { secret: string; uri: string }
export const enableTwoFactor = (code: string) => postJson(`${base}/auth/2fa/enable`, { code }, withCookie)
export const disableTwoFactor = (code: string) => postJson(`${base}/auth/2fa/disable`, { code }, withCookie)
