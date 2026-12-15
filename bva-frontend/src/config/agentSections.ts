import type { CrmResource } from '../utils/crm'
import type { AgentSectionCode } from '../utils/tenantPanel'
import { appointments, bookings, properties, services, staff } from './crm/agenda'
import { leads } from './crm/clients'
import { orders, products, receivables } from './crm/commerce'
import { dispatches } from './crm/logistics'
import { socialPosts } from './crm/social'

/**
 * Qué datos de la empresa muestra la sección de cada agente (los mismos que usa para trabajar) y a
 * qué pestaña del panel lleva cada lista. Reusa la forma de mostrar de cada módulo (`config/crm`).
 */
export type AgentPreview = {
  resource: CrmResource
  /** Filtros de la lista: siempre pocas filas, lo más útil primero. */
  query: string
  title: string
  /** Módulo que tiene esos datos: sin él, la lista no se pide. */
  module: string
  /** Pestaña del panel donde se administran. */
  tab: string
  /** Cómo se ve: agenda, deudas, existencias, publicaciones por etapa, imágenes, lo que sabe el asistente o una lista corta. */
  view?: 'agenda' | 'aging' | 'stock' | 'posts' | 'media' | 'knowledge'
}

const catalog: AgentPreview[] = [
  { resource: services, query: 'status=active&limit=6', title: 'Servicios de su catálogo', module: 'appointments', tab: 'agenda' },
  { resource: products, query: 'status=active&limit=6', title: 'Productos de su catálogo', module: 'commerce', tab: 'ventas' },
]

export const AGENT_PREVIEWS: Readonly<Record<AgentSectionCode, readonly AgentPreview[]>> = Object.freeze({
  atencion: catalog,
  rag: [
    { resource: services, query: 'status=active&limit=50', title: 'Lo que sabe de sus servicios', module: 'appointments', tab: 'agenda', view: 'knowledge' },
    { resource: products, query: 'status=active&limit=50', title: 'Lo que sabe de sus productos', module: 'commerce', tab: 'ventas', view: 'knowledge' },
  ],
  citas: [{ resource: appointments, query: 'limit=100', title: 'Agenda de la semana', module: 'appointments', tab: 'agenda', view: 'agenda' }],
  reservas: [
    { resource: properties, query: 'limit=6', title: 'Sus propiedades', module: 'tourism', tab: 'reservas' },
    { resource: bookings, query: 'limit=6', title: 'Últimas reservas', module: 'tourism', tab: 'reservas' },
  ],
  ventas: [{ resource: leads, query: 'limit=6', title: 'Sus prospectos', module: 'crm', tab: 'clientes' }],
  cobros: [{ resource: receivables, query: 'status=overdue&limit=20', title: 'Lo que le deben', module: 'commerce', tab: 'cobros', view: 'aging' }],
  inventario: [{ resource: products, query: 'status=low&limit=12', title: 'Existencias por agotarse', module: 'commerce', tab: 'ventas', view: 'stock' }],
  logistica: [{ resource: dispatches, query: 'limit=6', title: 'Despachos', module: 'commerce', tab: 'logistica' }],
  facturas: [],
  contable: [{ resource: orders, query: 'limit=6', title: 'Últimos pedidos', module: 'commerce', tab: 'ventas' }],
  analista: [
    { resource: orders, query: 'limit=4', title: 'Últimos pedidos', module: 'commerce', tab: 'ventas' },
    { resource: leads, query: 'limit=4', title: 'Últimos prospectos', module: 'crm', tab: 'clientes' },
    { resource: appointments, query: 'limit=4', title: 'Últimas citas', module: 'appointments', tab: 'agenda' },
  ],
  rrhh: [{ resource: staff, query: 'limit=6', title: 'Su personal', module: 'appointments', tab: 'agenda' }],
  cumplimiento: [],
  redes: [{ resource: socialPosts, query: 'limit=40', title: 'Sus publicaciones, de la idea a la red', module: 'campaigns', tab: 'redes', view: 'posts' }],
  multimedia: [{ resource: socialPosts, query: 'limit=24', title: 'Imágenes de sus publicaciones', module: 'campaigns', tab: 'redes', view: 'media' }],
})

/** Pestaña del panel de cada módulo, para el enlace «abrir el módulo» de un aviso. */
export const MODULE_TAB: Readonly<Record<string, string>> = Object.freeze({
  appointments: 'agenda', commerce: 'ventas', crm: 'clientes', tourism: 'reservas', campaigns: 'redes',
})

/** Adónde lleva el resultado de cada acción una vez hecha. */
export const ACTION_TAB: Readonly<Record<string, string>> = Object.freeze({
  social_drafts: 'redes', report_file: 'archivos', restock_file: 'archivos', assign_dispatches: 'logistica',
})
