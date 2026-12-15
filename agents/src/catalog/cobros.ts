import { cents, duplicates, listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, integer, s } from '../core/schema.js'
import type { AgentDefinition, ExchangeRate, OverdueTotal, ReceivableInfo, RunMemory } from '../core/types.js'
import { cuentasPorCobrar, tipoCambio } from './tools.js'

type Reminder = { cuentaId: string; cliente: string; canal: string; tono: string; mensaje: string }
type Receivables = { cuentas: ReceivableInfo[]; vencidoTotal: OverdueTotal[] }

/** Días de atraso a partir de los cuales el tono es firme. */
const FIRM_AFTER_DAYS = 30
const expectedTone = (account: ReceivableInfo) => (account.daysOverdue > FIRM_AFTER_DAYS ? 'firme' : 'amable')
const expectedChannel = (account: ReceivableInfo) => (account.hasPhone ? 'whatsapp' : account.hasEmail ? 'correo' : 'llamada')
const fetched = (memory: RunMemory) => memory.results<Receivables>('cuentas_por_cobrar')
const accounts = (memory: RunMemory) => fetched(memory).flatMap((r) => r.cuentas ?? [])

/** ¿El mensaje dice el saldo? Acepta 150000, 150 000, 150.000, 150,000 y con decimales. */
export function mentionsAmount(message: string, balance: string): boolean {
  const amount = Number(balance)
  const digits = message.replace(/(\d)[\s.,  ](?=\d{3}(?!\d))/g, '$1')
  const numbers = [...digits.matchAll(/\d+(?:[.,]\d{1,2})?/g)].map((m) => Number(m[0].replace(',', '.')))
  return numbers.some((n) => Math.abs(n - amount) < 0.01)
}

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
    'Tu tarea: revisar las cuentas con cuentas_por_cobrar (diasPorVencer y limite de la entrada) y preparar un recordatorio por cada cuenta de "cuentas".',
    `Tono: amable si aún no vence o lleva hasta ${FIRM_AFTER_DAYS} días de atraso; firme después. Nunca amenaces ni menciones acciones legales.`,
    'El mensaje indica número de factura, el saldo EXACTO (balance, con su moneda), fecha de vencimiento y pide el comprobante de SINPE Móvil o transferencia.',
    'Canal: whatsapp si tiene teléfono (hasPhone), correo si solo tiene correo, llamada si no tiene ninguno.',
    'Si hay saldos en dólares, consulta tipo_cambio. Los totales (totalVencidoCRC, totalesPorMoneda, avisos) los calcula el sistema: no hace falta llenarlos.',
  ].join('\n'),
  tools: [cuentasPorCobrar, tipoCambio],
  requiredTools: ['cuentas_por_cobrar'],
  output: s.object(
    {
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
      totalesPorMoneda: s.array(s.object({ moneda: s.string(), saldo: s.number(), cuentas: s.integer() })),
      avisos: s.array(s.string()),
      resumen: s.string(),
    },
    ['totalesPorMoneda', 'avisos'],
  ),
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
      // Un monto equivocado en un cobro es grave: el mensaje debe decir el saldo exacto.
      if (!mentionsAmount(r.mensaje, account.balance)) problems.push(`El mensaje de la cuenta ${r.cuentaId} debe decir el saldo exacto: ${account.balance} ${account.currency}`)
    }
    const owesDollars = data.some((a) => a.currency === 'USD') || fetched(memory).some((r) => r.vencidoTotal?.some((t) => t.currency === 'USD'))
    if (owesDollars && memory.results('tipo_cambio').length === 0) problems.push('Hay saldos en dólares: consulta tipo_cambio')
    return problems
  },
  finalize(output, memory) {
    const byId = new Map(accounts(memory).map((a) => [a.id, a]))
    const totals = fetched(memory).at(-1)?.vencidoTotal ?? []
    const rate = memory.results<ExchangeRate>('tipo_cambio').at(-1)?.sell
    // Total vencido de TODAS las cuentas, calculado en código, en colones (dólares al tipo de venta del BCCR).
    const avisos: string[] = []
    let total = 0
    for (const t of totals) {
      if (t.currency === 'CRC') total += cents(t.balance)
      else if (t.currency === 'USD' && rate) total += Math.round(cents(t.balance) * rate)
      else if (t.currency === 'USD') avisos.push(`No se pudo obtener el tipo de cambio: ${t.balance} USD vencidos no están sumados en colones`)
      else avisos.push(`${t.balance} ${t.currency} vencidos no están sumados en colones (sin tipo de cambio para esa moneda)`)
    }
    const listed = [...byId.values()].filter((a) => a.daysOverdue > 0).length
    const overdueAccounts = totals.reduce((sum, t) => sum + t.accounts, 0)
    if (overdueAccounts > listed) avisos.push(`Hay ${overdueAccounts} cuentas vencidas y se prepararon recordatorios para ${listed}: suba el límite para verlas todas`)
    return {
      ...output,
      totalVencidoCRC: total / 100,
      totalesPorMoneda: totals.map((t) => ({ moneda: t.currency, saldo: Number(t.balance), cuentas: t.accounts })),
      avisos,
      recordatorios: (output.recordatorios as Reminder[]).map((r) => ({ ...r, cliente: byId.get(r.cuentaId)?.customer ?? r.cliente })),
    }
  },
  // Solo el tono firme pide aprobación. Los avisos (cuentas que no se listaron, montos sin convertir)
  // son informativos: quedan visibles en `avisos` sin frenar el resultado.
  review: (output) =>
    (output.recordatorios as Array<{ tono: string }>).some((r) => r.tono === 'firme') ? 'Hay recordatorios en tono firme: revisar antes de enviar' : null,
}
