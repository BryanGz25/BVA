import { cents, duplicates, listOf, rows, unknownIds } from '../core/checks.js'
import { asObject, clip, integer, s } from '../core/schema.js'
import type { AgentDefinition, ExchangeRate, ReceivableInfo, RunMemory } from '../core/types.js'
import { cuentasPorCobrar, tipoCambio } from './tools.js'

type Reminder = { cuentaId: string; cliente: string; canal: string; tono: string; mensaje: string }

/** Días de atraso a partir de los cuales el tono es firme. */
const FIRM_AFTER_DAYS = 30
const expectedTone = (account: ReceivableInfo) => (account.daysOverdue > FIRM_AFTER_DAYS ? 'firme' : 'amable')
const expectedChannel = (account: ReceivableInfo) => (account.hasPhone ? 'whatsapp' : account.hasEmail ? 'correo' : 'llamada')
const accounts = (memory: RunMemory) => rows<ReceivableInfo>(memory, 'cuentas_por_cobrar')

/** Cobros: prepara recordatorios de pago con el tono según el atraso. No envía ni cobra nada. */
export const cobros: AgentDefinition = {
  code: 'cobros',
  slug: 'collections',
  name: 'Gestión de cobros',
  area: 'Contabilidad',
  description: 'Revisa las cuentas por cobrar, calcula lo vencido y redacta recordatorios de pago (SINPE o transferencia).',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { diasPorVencer: 5, limite: 20 },
  parseInput(raw) {
    const body = asObject(raw)
    return { diasPorVencer: integer(body.diasPorVencer, 'diasPorVencer', 0, 30, 5), limite: integer(body.limite, 'limite', 1, 50, 20) }
  },
  summarize: (input) => clip(`Cobros: vencidas y por vencer en ${input.diasPorVencer} días (máx. ${input.limite})`),
  instructions: [
    'Tu tarea: revisar las cuentas con cuentas_por_cobrar (diasPorVencer y limite de la entrada) y preparar un recordatorio por cada cuenta.',
    `Tono: amable si aún no vence o lleva hasta ${FIRM_AFTER_DAYS} días de atraso; firme después. Nunca amenaces ni menciones acciones legales.`,
    'El mensaje indica número de factura, saldo, fecha de vencimiento y pide el comprobante de SINPE Móvil o transferencia.',
    'Canal: whatsapp si tiene teléfono (hasPhone), correo si solo tiene correo, llamada si no tiene ninguno.',
    'Si hay saldos en dólares, consulta tipo_cambio (el total en colones se calcula solo).',
  ].join('\n'),
  tools: [cuentasPorCobrar, tipoCambio],
  requiredTools: ['cuentas_por_cobrar'],
  output: s.object({
    recordatorios: s.array(
      s.object({
        cuentaId: s.string(),
        cliente: s.string(),
        canal: s.enum(['whatsapp', 'correo', 'llamada']),
        tono: s.enum(['amable', 'firme']),
        mensaje: s.string(),
      }),
    ),
    totalVencidoCRC: s.number(),
    resumen: s.string(),
  }),
  verify(output, memory) {
    const data = accounts(memory)
    const byId = new Map(data.map((a) => [a.id, a]))
    const reminders = output.recordatorios as Reminder[]
    const ids = reminders.map((r) => r.cuentaId)
    const problems: string[] = []
    const invented = unknownIds(ids, byId.keys())
    if (invented.length) problems.push(`Estas cuentas no existen: ${listOf(invented)}`)
    const repeated = duplicates(ids)
    if (repeated.length) problems.push(`Cuentas repetidas: ${listOf(repeated)}`)
    const missing = [...byId.keys()].filter((id) => !ids.includes(id))
    if (missing.length) problems.push(`Faltan recordatorios para: ${listOf(missing)}`)
    for (const r of reminders) {
      const account = byId.get(r.cuentaId)
      if (!account) continue
      if (r.tono !== expectedTone(account)) problems.push(`La cuenta ${r.cuentaId} lleva ${account.daysOverdue} días de atraso: tono ${expectedTone(account)}`)
      if (r.canal !== expectedChannel(account)) problems.push(`La cuenta ${r.cuentaId} debe ir por ${expectedChannel(account)}`)
    }
    if (data.some((a) => a.currency === 'USD') && memory.results('tipo_cambio').length === 0) {
      problems.push('Hay saldos en dólares: consulta tipo_cambio')
    }
    return problems
  },
  finalize(output, memory) {
    const byId = new Map(accounts(memory).map((a) => [a.id, a]))
    const rate = memory.results<ExchangeRate>('tipo_cambio').at(-1)?.sell
    // Total vencido calculado en código, en colones (los dólares al tipo de venta del BCCR).
    let total = 0
    for (const a of byId.values()) {
      if (a.daysOverdue <= 0) continue
      if (a.currency === 'CRC') total += cents(a.balance)
      else if (a.currency === 'USD' && rate) total += Math.round(cents(a.balance) * rate)
    }
    return {
      ...output,
      totalVencidoCRC: total / 100,
      recordatorios: (output.recordatorios as Reminder[]).map((r) => ({ ...r, cliente: byId.get(r.cuentaId)?.customer ?? r.cliente })),
    }
  },
  review: (output) =>
    (output.recordatorios as Array<{ tono: string }>).some((r) => r.tono === 'firme')
      ? 'Hay recordatorios en tono firme: revisar antes de enviar'
      : null,
}
