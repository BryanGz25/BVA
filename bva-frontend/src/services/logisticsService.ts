import { crmGet, crmSend } from './crmService'
export type RouteStop = { id: string | number; address: string | null; orderId: string | number | null; position: number; status: 'pending' | 'delivered' | 'failed' }
const path = (id: string | number) => `/logistics/dispatches/${id}/stops`
export const fetchStops = (id: string | number, signal?: AbortSignal) => crmGet<{ items: RouteStop[] }>(path(id), signal)
export const addStop = (id: string | number, address: string, orderId: string) => crmSend('POST', path(id), { address, orderId: orderId || null })
export const reorderStops = (id: string | number, ids: (string | number)[]) => crmSend('PATCH', `${path(id)}/reorder`, { ids })
export const markStop = (id: string | number, stopId: string | number, status: RouteStop['status']) => crmSend('PATCH', `${path(id)}/${stopId}`, { status })
