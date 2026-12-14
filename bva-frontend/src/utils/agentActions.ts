/** Lo que se puede hacer con el resultado de un agente en su sección del panel (funciones puras). */
import type { RunActionView } from '../services/agentWorkService'

type Json = Record<string, unknown>
const list = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : [])
const str = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '')

/** Un mensaje del resultado listo para enviar por WhatsApp. `key` es su posición (la usa la API). */
export type WhatsappItem = { key: string; who: string; detail: string; text: string; phone: string | null }

/** Los mensajes de WhatsApp que trae el resultado de cada agente. Atención: uno, a un teléfono que se indica. */
export function whatsappItems(code: string, output: unknown): WhatsappItem[] {
  const data = (output ?? {}) as Json
  if (code === 'citas') return list(data.mensajes).map((m, i) => ({ key: String(i), who: str(m.cliente), detail: '', text: str(m.mensaje), phone: str(m.telefono) || null }))
  if (code === 'cobros') {
    return list(data.recordatorios).map((r, i) => ({ key: String(i), who: str(r.cliente), detail: `Tono ${str(r.tono)}`, text: str(r.mensaje), phone: null }))
  }
  if (code === 'ventas') {
    return list(data.seguimientos).map((s, i) => ({ key: String(i), who: str(s.nombre), detail: `Prioridad ${str(s.prioridad)} · ${str(s.siguientePaso)}`, text: str(s.mensaje), phone: null }))
  }
  if (code === 'atencion' && str(data.respuesta)) return [{ key: '0', who: '', detail: '', text: str(data.respuesta), phone: null }]
  return []
}

/** Cómo quedó un elemento: enviado desde el panel, abierto en WhatsApp o nada todavía. */
export function doneMode(actions: readonly RunActionView[], action: string, key = 'all'): string | null {
  return actions.find((a) => a.action === action && a.itemKey === key)?.mode ?? null
}

/** ¿El resultado se puede usar? Lo que quedó en revisión espera la aprobación de una persona. */
export const usable = (run: { result: string; approvedAt?: string | null; output?: unknown }) =>
  run.result !== 'error' && run.output !== undefined && run.output !== null && (run.result === 'ok' || Boolean(run.approvedAt))

/** Facturas: solo se registra lo que el agente reconoció como factura. */
export const isInvoice = (output: unknown) => (output as Json | null)?.esFactura === true
