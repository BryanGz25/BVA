/** Datos de ejemplo del panel de super administrador (se reemplazan por la API cuando esté conectada). */
import type { BlockContent, BlockState } from '../utils/blocks'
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

/** Fecha (AAAA-MM-DD) a `days` días de hoy: los ejemplos se mantienen vigentes con el tiempo. */
const daysFromToday = (days: number): string => {
  const d = new Date()
  d.setUTCHours(12, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export type TenantStatus = 'Activa' | 'Suspendida' | 'En prueba'

/**
 * Empresa cliente de ejemplo. `kind` dice si tiene página blanca (con su `plan`) o modular
 * (con sus `modules`). `site` alimenta la vista previa de su página en el panel.
 */
export type DemoTenant = {
  id: number
  name: string
  slug: string
  email: string
  business: string
  kind: 'blanca' | 'modular'
  /** Plan de página blanca (basica, negocio, premium). En modular no se usa. */
  plan: string
  status: TenantStatus
  modules: ModuleKey[]
  billing: 'mensual' | 'anual'
  since: string
  nextCharge: string
  /** Diseño de su página: plantilla de contenido, color, letra y estilo (clasico, moderno, editorial). */
  site: {
    template: string
    color: string
    headline?: string
    font?: string
    layout?: string
    /** Contenido de las secciones extra (Nosotros, opiniones…), si no es el de su plantilla. */
    content?: string
    /** Textos y productos propios de la empresa (si no, los de la plantilla de su rubro). */
    lead?: string
    ctaLabel?: string
    itemsTitle?: string
    items?: { name: string; price: string }[]
    /** Página blanca: orden y visibilidad de sus secciones, y sus textos propios (ver config/blocks.ts). */
    blocks?: BlockState[]
    blockContent?: BlockContent
  }
}

export const DEMO_TENANTS: DemoTenant[] = [
  {
    id: 1,
    name: 'Hotel Selva Verde',
    slug: 'selva-verde',
    email: 'reservas@selvaverde.cr',
    business: 'turismo',
    kind: 'modular',
    plan: '',
    status: 'Activa',
    modules: ['crm', 'tourism', 'campaigns', 'ai_agents'],
    billing: 'anual',
    since: daysFromToday(-310),
    nextCharge: daysFromToday(55),
    site: {
      template: 'turismo',
      color: '#0f766e',
      headline: 'Despierte entre la selva',
      font: 'clasica',
      layout: 'editorial',
    },
  },
  {
    id: 2,
    name: 'Clínica Dental Sonría',
    slug: 'sonria',
    email: 'citas@sonria.cr',
    business: 'profesional',
    kind: 'modular',
    plan: '',
    status: 'Activa',
    modules: ['crm', 'appointments'],
    billing: 'mensual',
    since: daysFromToday(-150),
    nextCharge: daysFromToday(4),
    site: {
      template: 'salud',
      color: '#2f5bff',
      headline: 'Su sonrisa, sin esperas',
      font: 'amigable',
      layout: 'moderno',
      lead: 'Limpiezas, ortodoncia y blanqueamiento con odontólogos certificados. Reserve su cita en línea.',
      itemsTitle: 'Tratamientos',
      items: [
        { name: 'Limpieza dental', price: '₡25 000' },
        { name: 'Blanqueamiento', price: '₡120 000' },
        { name: 'Valoración de ortodoncia', price: '₡15 000' },
      ],
    },
  },
  {
    id: 3,
    name: 'Tienda Café Monteverde',
    slug: 'cafe-monteverde',
    email: 'ventas@cafemonteverde.cr',
    business: 'tienda',
    kind: 'modular',
    plan: '',
    status: 'Activa',
    modules: ['commerce', 'campaigns', 'ai_agents'],
    billing: 'anual',
    since: daysFromToday(-220),
    nextCharge: daysFromToday(145),
    site: {
      template: 'cafeteria',
      color: '#8b5e3c',
      headline: 'Café de altura, directo a su casa',
      font: 'clasica',
      layout: 'clasico',
    },
  },
  {
    id: 4,
    name: 'Taller Mecánico Rojas',
    slug: 'taller-rojas',
    email: 'taller.rojas@gmail.com',
    business: 'taller',
    kind: 'blanca',
    plan: 'basica',
    status: 'Suspendida',
    modules: [],
    billing: 'mensual',
    since: daysFromToday(-95),
    nextCharge: daysFromToday(-12),
    site: { template: 'taller', color: '#e4572e', font: 'moderna', layout: 'moderno' },
  },
  {
    id: 5,
    name: 'Café La Esquina',
    slug: 'cafe-la-esquina',
    email: 'hola@laesquina.cr',
    business: 'restaurante',
    kind: 'blanca',
    plan: 'negocio',
    status: 'Activa',
    modules: [],
    billing: 'anual',
    since: daysFromToday(-60),
    nextCharge: daysFromToday(305),
    site: { template: 'cafeteria', color: '#8b5e3c', font: 'clasica', layout: 'clasico' },
  },
  {
    id: 6,
    name: 'Estudio Bella',
    slug: 'estudio-bella',
    email: 'agenda@estudiobella.cr',
    business: 'belleza',
    kind: 'blanca',
    plan: 'premium',
    status: 'En prueba',
    modules: [],
    billing: 'mensual',
    since: daysFromToday(-5),
    nextCharge: daysFromToday(9),
    site: { template: 'belleza', color: '#b83280', font: 'amigable', layout: 'editorial' },
  },
  {
    id: 7,
    name: 'Solís & Asociados',
    slug: 'solis-asociados',
    email: 'contacto@solis.cr',
    business: 'profesional',
    kind: 'blanca',
    plan: 'negocio',
    status: 'Activa',
    modules: [],
    billing: 'mensual',
    since: daysFromToday(-40),
    nextCharge: daysFromToday(-2),
    site: { template: 'profesional', color: '#0f766e', font: 'moderna', layout: 'moderno' },
  },
  {
    id: 8,
    name: 'Soda La Amistad',
    slug: 'soda-la-amistad',
    email: 'soda.amistad@gmail.com',
    business: 'restaurante',
    kind: 'modular',
    plan: '',
    status: 'Activa',
    modules: ['commerce', 'ai_agents'],
    billing: 'mensual',
    since: daysFromToday(-75),
    nextCharge: daysFromToday(15),
    site: {
      template: 'cafeteria',
      color: '#e4572e',
      content: 'soda',
      headline: 'Casados y batidos como en casa',
      font: 'amigable',
      layout: 'clasico',
      lead: 'Comida típica hecha al momento en Heredia. Pida por la página y pase a recoger, o se lo llevamos.',
      ctaLabel: 'Ver el menú',
      itemsTitle: 'Menú del día',
      items: [
        { name: 'Casado con pollo', price: '₡3 800' },
        { name: 'Gallo pinto con huevo', price: '₡2 900' },
        { name: 'Batido de cas en leche', price: '₡1 500' },
      ],
    },
  },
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
  {
    when: '24 nov · 10:42',
    who: 'admin@bva',
    action: 'Activó el módulo Campañas',
    target: 'Tienda Café Monteverde',
    ip: '190.x.x.21',
  },
  {
    when: '24 nov · 10:15',
    who: 'admin@bva',
    action: 'Creó la promoción "Black Friday"',
    target: 'Tienda Café Monteverde',
    ip: '190.x.x.21',
  },
  {
    when: '23 nov · 16:03',
    who: 'admin@bva',
    action: 'Suspendió la empresa',
    target: 'Taller Mecánico Rojas',
    ip: '190.x.x.21',
  },
  {
    when: '23 nov · 09:30',
    who: 'sistema',
    action: 'Bloqueó la IP por 20 intentos fallidos',
    target: '45.x.x.8',
    ip: '—',
  },
  {
    when: '22 nov · 14:20',
    who: 'admin@bva',
    action: 'Creó la empresa',
    target: 'Clínica Dental Sonría',
    ip: '190.x.x.21',
  },
]

export const DEMO_CAMPAIGNS = [
  {
    name: 'Black Friday',
    tenant: 'Tienda Café Monteverde',
    discount: '20 %',
    period: '24–30 nov',
    status: 'Vigente',
  },
  {
    name: 'Temporada verde',
    tenant: 'Hotel Selva Verde',
    discount: '2x1 noches',
    period: '1–31 dic',
    status: 'Programada',
  },
  {
    name: 'Limpieza gratis',
    tenant: 'Clínica Dental Sonría',
    discount: 'Gratis',
    period: 'Octubre',
    status: 'Finalizada',
  },
]

export const DEMO_REQUESTS = [
  {
    name: 'María Quesada',
    from: 'Formulario web',
    topic: 'Página blanca para spa',
    stage: 'Nueva',
  },
  {
    name: 'Grupo Pacífico',
    from: 'WhatsApp',
    topic: 'Sistema modular de reservas',
    stage: 'En contacto',
  },
  {
    name: 'Ferretería El Tornillo',
    from: 'Formulario web',
    topic: 'Tienda en línea',
    stage: 'Cotizada',
  },
  { name: 'Dr. Salas', from: 'Compra directa', topic: 'Página blanca clínica', stage: 'Ganada' },
]

/**
 * Licencias de agentes por empresa (membresía aparte). `agent` es un id del catálogo
 * (config/agents.ts); `used` son las ejecuciones del mes en curso. En la API real salen de
 * `agent_licenses` y `agent_runs` (rama de Víctor).
 */
export type DemoAgentLicense = { tenant: string; agent: string; used: number; status: 'Activo' | 'Pausado' }

export const DEMO_AGENT_LICENSES: DemoAgentLicense[] = [
  { tenant: 'Hotel Selva Verde', agent: 'reservas', used: 41, status: 'Activo' },
  { tenant: 'Hotel Selva Verde', agent: 'atencion', used: 2_480, status: 'Activo' },
  { tenant: 'Tienda Café Monteverde', agent: 'inventario', used: 33, status: 'Activo' },
  { tenant: 'Tienda Café Monteverde', agent: 'cobros', used: 58, status: 'Activo' },
  { tenant: 'Clínica Dental Sonría', agent: 'citas', used: 12, status: 'Pausado' },
]

export const DEMO_BLOCKS = [
  {
    id: 1,
    kind: 'IP',
    target: '45.x.x.8',
    reason: '20 intentos fallidos',
    since: '23 nov · 09:30',
  },
  {
    id: 2,
    kind: 'Usuario',
    target: 'recepcion@selvaverde.cr',
    reason: '5 intentos fallidos',
    since: '21 nov · 18:11',
  },
]
