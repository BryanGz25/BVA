/** Pestañas del panel para los módulos operativos: solo las de los módulos activos de la empresa. */
import type { TenantRole } from '../services/tenantPanelService'

export const CRM_TABS = ['clientes', 'agenda', 'reservas', 'ventas', 'cobros', 'logistica', 'redes', 'plan'] as const
export type CrmTab = (typeof CRM_TABS)[number]

/** Módulo que habilita cada pestaña (cobros y logística forman parte de comercio; las redes, de campañas). El plan no depende de ninguno. */
const MODULE: Record<Exclude<CrmTab, 'plan'>, string> = {
  clientes: 'crm',
  agenda: 'appointments',
  reservas: 'tourism',
  ventas: 'commerce',
  cobros: 'commerce',
  logistica: 'commerce',
  redes: 'campaigns',
}

export const crmTabsFor = (role: TenantRole, modules: readonly string[]): CrmTab[] =>
  CRM_TABS.filter((tab) => {
    if (tab === 'plan') return role === 'owner' || role === 'admin'
    // El auditor no participa en las redes sociales (matriz de permisos).
    if (tab === 'redes' && role === 'viewer') return false
    return modules.includes(MODULE[tab])
  })

export const isCrmTab = (tab: string): tab is CrmTab => (CRM_TABS as readonly string[]).includes(tab)
