/** Datos de ejemplo del panel de super administrador (se reemplazan por la API). */
export type ModuleKey = 'crm' | 'appointments' | 'tourism' | 'commerce' | 'campaigns' | 'ai_agents'

export const MODULE_LABELS: Record<ModuleKey, string> = {
  crm: 'CRM',
  appointments: 'Citas',
  tourism: 'Turismo',
  commerce: 'Comercio',
  campaigns: 'Campañas',
  ai_agents: 'Agentes IA',
}

export const MODULE_KEYS = Object.keys(MODULE_LABELS) as ModuleKey[]

export type DemoTenant = { id: number; name: string; plan: string; status: 'Activa' | 'Suspendida'; modules: ModuleKey[] }

export const DEMO_TENANTS: DemoTenant[] = [
  { id: 1, name: 'Hotel Selva Verde', plan: 'Modular', status: 'Activa', modules: ['crm', 'appointments', 'tourism', 'campaigns'] },
  { id: 2, name: 'Clínica Dental Sonría', plan: 'Página blanca', status: 'Activa', modules: ['appointments', 'crm'] },
  { id: 3, name: 'Tienda Café Monteverde', plan: 'Modular', status: 'Activa', modules: ['commerce', 'campaigns', 'ai_agents'] },
  { id: 4, name: 'Taller Mecánico Rojas', plan: 'Página blanca', status: 'Suspendida', modules: [] },
]

export const DEMO_STATS = [
  { label: 'Empresas activas', value: '3' },
  { label: 'Ingresos del mes', value: '₡4,8 M' },
  { label: 'Solicitudes nuevas', value: '12' },
  { label: 'Campañas vigentes', value: '2' },
]

export const DEMO_INCOME = [
  { month: 'Jun', value: 2.1 },
  { month: 'Jul', value: 2.8 },
  { month: 'Ago', value: 3.2 },
  { month: 'Sep', value: 3.9 },
  { month: 'Oct', value: 4.4 },
  { month: 'Nov', value: 4.8 },
]

export const DEMO_AUDIT = [
  { when: '24 nov · 10:42', who: 'admin@bva', action: 'Activó el módulo Campañas', target: 'Tienda Café Monteverde', ip: '190.x.x.21' },
  { when: '24 nov · 10:15', who: 'admin@bva', action: 'Creó la promoción "Black Friday"', target: 'Tienda Café Monteverde', ip: '190.x.x.21' },
  { when: '23 nov · 16:03', who: 'admin@bva', action: 'Suspendió la empresa', target: 'Taller Mecánico Rojas', ip: '190.x.x.21' },
  { when: '23 nov · 09:30', who: 'sistema', action: 'Bloqueó la IP por 20 intentos fallidos', target: '45.x.x.8', ip: '—' },
  { when: '22 nov · 14:20', who: 'admin@bva', action: 'Creó la empresa', target: 'Clínica Dental Sonría', ip: '190.x.x.21' },
]

export const DEMO_CAMPAIGNS = [
  { name: 'Black Friday', tenant: 'Tienda Café Monteverde', discount: '20 %', period: '24–30 nov', status: 'Vigente' },
  { name: 'Temporada verde', tenant: 'Hotel Selva Verde', discount: '2x1 noches', period: '1–31 dic', status: 'Programada' },
  { name: 'Limpieza gratis', tenant: 'Clínica Dental Sonría', discount: 'Gratis', period: 'Octubre', status: 'Finalizada' },
]

export const DEMO_REQUESTS = [
  { name: 'María Quesada', from: 'Formulario web', topic: 'Página blanca para spa', stage: 'Nueva' },
  { name: 'Grupo Pacífico', from: 'WhatsApp', topic: 'Sistema modular de reservas', stage: 'En contacto' },
  { name: 'Ferretería El Tornillo', from: 'Formulario web', topic: 'Tienda en línea', stage: 'Cotizada' },
  { name: 'Dr. Salas', from: 'Compra directa', topic: 'Página blanca clínica', stage: 'Ganada' },
]

export const DEMO_AGENTS = [
  { name: 'Asistente de reservas', tenant: 'Hotel Selva Verde', model: 'Claude', status: 'Activo' },
  { name: 'Ventas por WhatsApp', tenant: 'Tienda Café Monteverde', model: 'DeepSeek', status: 'Activo' },
  { name: 'Recordatorio de citas', tenant: 'Clínica Dental Sonría', model: 'OpenAI', status: 'Pausado' },
]

export const DEMO_BLOCKS = [
  { id: 1, kind: 'IP', target: '45.x.x.8', reason: '20 intentos fallidos', since: '23 nov · 09:30' },
  { id: 2, kind: 'Usuario', target: 'recepcion@selvaverde.cr', reason: '5 intentos fallidos', since: '21 nov · 18:11' },
]
