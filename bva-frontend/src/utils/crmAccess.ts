/** Qué puede hacer cada rol en las listas. El servidor aplica los mismos permisos. */
import type { TenantRole } from '../services/tenantPanelService'
import type { Access, CrmAction, CrmResource, CrmRow } from './crm'

export function canDo(role: TenantRole, access: Access | 'read'): boolean {
  if (access === 'read') return true
  if (access === 'write') return role !== 'viewer'
  return role === 'owner' || role === 'admin'
}

export const actionsFor = (resource: CrmResource, role: TenantRole, row: CrmRow): CrmAction[] =>
  (resource.actions ?? []).filter((action) => canDo(role, action.access) && (action.when?.(row) ?? true))
