/**
 * Catálogo de módulos que el super administrador puede habilitar a cada empresa.
 * Todo módulo nace apagado: un cliente solo ve lo que se le activó (denegar por defecto).
 */
export const MODULE_CATALOG = Object.freeze([
  { key: 'crm', label: 'CRM de clientes y oportunidades' },
  { key: 'appointments', label: 'Citas y agenda' },
  { key: 'tourism', label: 'Turismo: propiedades y reservas' },
  { key: 'commerce', label: 'Comercio: productos, pedidos e inventario' },
  { key: 'campaigns', label: 'Promociones y campañas en su página' },
  { key: 'ai_agents', label: 'Agentes de inteligencia artificial' },
] as const)

export type ModuleKey = (typeof MODULE_CATALOG)[number]['key']
export const MODULE_KEYS = MODULE_CATALOG.map((item) => item.key) as ModuleKey[]
export const isModuleKey = (value: unknown): value is ModuleKey =>
  typeof value === 'string' && (MODULE_KEYS as string[]).includes(value)
