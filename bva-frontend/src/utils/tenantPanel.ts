/**
 * Panel de empresas: qué pestañas ve cada rol y qué puede hacer. El servidor aplica los mismos
 * permisos (requireRole); aquí solo se ocultan las opciones que no le servirían.
 */
import type { TenantRole } from '../services/tenantPanelService'
import { CRM_TABS, crmTabsFor } from './crmTabs'

export const PANEL_TABS = ['inicio', 'solicitudes', ...CRM_TABS, 'modulos', 'agentes', 'equipo', 'privacidad'] as const
export type PanelTab = (typeof PANEL_TABS)[number]

type BaseTab = Exclude<PanelTab, (typeof CRM_TABS)[number]>

const ACCESS: Record<BaseTab, readonly TenantRole[]> = {
  inicio: ['owner', 'admin', 'agent', 'viewer'],
  // Datos personales de los clientes de la empresa: el visor no los ve (GET /tenant/requests).
  solicitudes: ['owner', 'admin', 'agent'],
  modulos: ['owner', 'admin', 'agent', 'viewer'],
  agentes: ['owner', 'admin', 'agent', 'viewer'],
  equipo: ['owner', 'admin'],
  privacidad: ['owner', 'admin', 'agent', 'viewer'],
}

export function tabsFor(role: TenantRole, modules: readonly string[] = []): PanelTab[] {
  const operational: readonly PanelTab[] = crmTabsFor(role, modules)
  return PANEL_TABS.filter((t) => (t in ACCESS ? ACCESS[t as BaseTab].includes(role) : operational.includes(t)))
}

/** Roles que puede crear cada rol: solo un dueño crea otro dueño (igual que el servidor). */
export const creatableRoles = (role: TenantRole): TenantRole[] =>
  role === 'owner' ? ['owner', 'admin', 'agent', 'viewer'] : role === 'admin' ? ['admin', 'agent', 'viewer'] : []

/** Archivo con los datos del propio usuario (derecho de acceso, Ley 8968). */
export function myDataFile(data: Record<string, unknown>): { name: string; content: string } {
  return {
    name: `mis-datos-bva-${new Date().toISOString().slice(0, 10)}.json`,
    content: JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2),
  }
}
