/**
 * Panel de empresas: qué pestañas ve cada rol y qué puede hacer. El servidor aplica los mismos
 * permisos (requireRole); aquí solo se ocultan las opciones que no le servirían.
 */
import type { TenantRole } from '../services/tenantPanelService'
import { CRM_TABS, crmTabsFor } from './crmTabs'

/**
 * Agentes de IA con sección propia en el panel, en el orden del menú. Cada uno aparece solo si la
 * empresa tiene su licencia vigente y quien entra puede verlo (lo dice GET /agents).
 */
export const AGENT_SECTION_CODES = [
  'atencion', 'rag', 'citas', 'reservas', 'ventas', 'cobros', 'inventario', 'logistica', 'facturas', 'contable', 'analista', 'rrhh', 'cumplimiento', 'redes', 'multimedia',
] as const
export type AgentSectionCode = (typeof AGENT_SECTION_CODES)[number]
const AGENT_TABS = AGENT_SECTION_CODES.map((code) => `ia-${code}` as const)
export type AgentTab = (typeof AGENT_TABS)[number]
export const agentTabOf = (code: AgentSectionCode): AgentTab => `ia-${code}`
export const agentOfTab = (tab: string): AgentSectionCode | null => {
  const code = tab.startsWith('ia-') ? tab.slice(3) : ''
  return (AGENT_SECTION_CODES as readonly string[]).includes(code) ? (code as AgentSectionCode) : null
}

export const PANEL_TABS = ['inicio', 'solicitudes', 'whatsapp', ...CRM_TABS, ...AGENT_TABS, 'archivos', 'modulos', 'agentes', 'soporte', 'equipo', 'marca', 'perfil', 'privacidad'] as const
export type PanelTab = (typeof PANEL_TABS)[number]

type BaseTab = Exclude<PanelTab, (typeof CRM_TABS)[number] | AgentTab>

const ACCESS: Record<BaseTab, readonly TenantRole[]> = {
  inicio: ['owner', 'admin', 'agent', 'viewer'],
  // Datos personales de los clientes de la empresa: el visor no los ve (GET /tenant/requests).
  solicitudes: ['owner', 'admin', 'agent'],
  // Números y textos de clientes: el visor tampoco ve la bandeja (lo mismo que la API).
  whatsapp: ['owner', 'admin', 'agent'],
  // El auditor ve la lista, pero no sube ni descarga (lo mismo que la API).
  archivos: ['owner', 'admin', 'agent', 'viewer'],
  // El colaborador no gestiona lo contratado por la empresa.
  modulos: ['owner', 'admin', 'viewer'],
  agentes: ['owner', 'admin', 'agent', 'viewer'],
  // Cualquiera puede pedir ayuda a BVA; dueño y administrador ven todos los tickets de la empresa.
  soporte: ['owner', 'admin', 'agent', 'viewer'],
  // El auditor (viewer) ve el equipo en solo lectura.
  equipo: ['owner', 'admin', 'viewer'],
  marca: ['owner', 'admin'],
  perfil: ['owner', 'admin', 'agent', 'viewer'],
  privacidad: ['owner', 'admin', 'agent', 'viewer'],
}

/** Pestañas que además exigen un módulo contratado (la API responde 403 sin él). */
const NEEDS_MODULE: Partial<Record<BaseTab, string>> = { whatsapp: 'ai_agents', archivos: 'ai_agents' }

/** Pestañas de quien entra: por rol, por módulos contratados y una por cada agente con licencia que puede ver. */
export function tabsFor(role: TenantRole, modules: readonly string[] = [], agents: readonly string[] = []): PanelTab[] {
  const operational: readonly PanelTab[] = crmTabsFor(role, modules)
  const allowed = (t: BaseTab) => ACCESS[t].includes(role) && (!NEEDS_MODULE[t] || modules.includes(NEEDS_MODULE[t]))
  return PANEL_TABS.filter((t) => {
    const agent = agentOfTab(t)
    if (agent) return agents.includes(agent)
    return t in ACCESS ? allowed(t as BaseTab) : operational.includes(t)
  })
}

/** Roles que puede crear cada rol: solo un dueño crea otro dueño (igual que el servidor). */
export const creatableRoles = (role: TenantRole): TenantRole[] =>
  role === 'owner' ? ['owner', 'admin', 'agent', 'viewer'] : role === 'admin' ? ['admin', 'agent', 'viewer'] : []

/** ¿Puede gestionar a esta persona? Solo owner y admin; a un dueño solo lo gestiona otro dueño. */
export const canManageMember = (role: TenantRole, memberRole: TenantRole): boolean =>
  role === 'owner' || (role === 'admin' && memberRole !== 'owner')

/** Qué puede hacer cada rol con los agentes (el servidor aplica los mismos permisos). */
export const panelRights = (role: TenantRole) => {
  const manages = role === 'owner' || role === 'admin'
  // value: el valor del mes y el precio de las licencias (GET /agents/value), como en el servidor.
  return { approve: manages, tokens: manages, value: manages, seeOutput: role !== 'viewer' }
}

export type TokenState = 'active' | 'revoked' | 'expired'

export const tokenState = (token: { revokedAt: string | null; expiresAt: string }, now = Date.now()): TokenState =>
  token.revokedAt ? 'revoked' : new Date(token.expiresAt).getTime() <= now ? 'expired' : 'active'

/** Archivo con los datos del propio usuario (derecho de acceso, Ley 8968). */
export function myDataFile(data: Record<string, unknown>): { name: string; content: string } {
  return {
    name: `mis-datos-bva-${new Date().toISOString().slice(0, 10)}.json`,
    content: JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2),
  }
}

export type PanelGroup = 'negocio' | 'agentes' | 'cuenta' | 'ajustes'

/** Grupo de cada pestaña en el menú: el día a día, lo contratado con BVA y la configuración. */
const GROUP_OF: Partial<Record<PanelTab, PanelGroup>> = {
  plan: 'cuenta',
  modulos: 'cuenta',
  agentes: 'cuenta',
  soporte: 'cuenta',
  equipo: 'ajustes',
  marca: 'ajustes',
  perfil: 'ajustes',
  privacidad: 'ajustes',
}
const GROUP_ORDER: readonly PanelGroup[] = ['negocio', 'agentes', 'cuenta', 'ajustes']

/** Pestañas ordenadas por grupo (estable dentro de cada grupo) para el menú lateral. */
export function groupedTabs(tabs: readonly PanelTab[]): { id: PanelTab; group: PanelGroup }[] {
  return tabs
    .map((id) => ({ id, group: agentOfTab(id) ? ('agentes' as const) : (GROUP_OF[id] ?? 'negocio') }))
    .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
}
