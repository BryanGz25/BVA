/** Pestañas del panel para los módulos operativos: solo las de los módulos activos de la empresa. */
import type { TenantRole } from '../services/tenantPanelService'

export const CRM_TABS = ['clientes', 'agenda', 'reservas', 'ventas', 'cobros', 'logistica', 'plan'] as const
export type CrmTab = (typeof CRM_TABS)[number]

/** Módulo que habilita cada pestaña (cobros y logística forman parte de comercio). El plan no depende de ninguno. */
const MODULE: Record<Exclude<CrmTab, 'plan'>, string> = {
  clientes: 'crm',
  agenda: 'appointments',
  reservas: 'tourism',
  ventas: 'commerce',
  cobros: 'commerce',
  logistica: 'commerce',
}

export const crmTabsFor = (role: TenantRole, modules: readonly string[]): CrmTab[] =>
  CRM_TABS.filter((tab) => (tab === 'plan' ? role === 'owner' : modules.includes(MODULE[tab])))

export const isCrmTab = (tab: string): tab is CrmTab => (CRM_TABS as readonly string[]).includes(tab)
