import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findAgent, runAgent, type AgentDataPort } from '../src/index.js'
import { call, clock, ctx, final, reply, scriptedLlm } from './fixtures.js'

const runWith = async (code: string, input: Record<string, unknown>, steps: unknown[], data: Partial<AgentDataPort> = {}) => {
  const agent = findAgent(code)!
  const llm = scriptedLlm(steps.map((s) => (Array.isArray(s) ? reply(s) : final(s))))
  return runAgent(agent, agent.parseInput(input, clock), { ...ctx, data: { ...ctx.data, ...data } }, llm.llm)
}

/* ---------- Tipo de revisión ---------- */

test('review_kind: «approval» cuando el agente pide aprobación por diseño', async () => {
  const outcome = await runWith('redes', { tema: 'Lanzamiento', redes: ['facebook'], cantidad: 1 }, [
    [call('buscar_catalogo', { consulta: null })],
    { publicaciones: [{ red: 'facebook', texto: 'Nuevo servicio', hashtags: ['promo'], horaSugerida: 'martes 9:00', ideaVisual: 'Foto' }] },
  ])
  assert.equal(outcome.result, 'revisar')
  assert.equal(outcome.reviewKind, 'approval')
})

test('review_kind: «verification» cuando se agotan las correcciones; null si termina ok o con error', async () => {
  const bad = { respuesta: 'Cuesta 25 000', fuentes: ['Producto inventado'], sinInformacion: false }
  const pending = await runWith('rag', { pregunta: '¿Precio?' }, [[call('buscar_catalogo', { consulta: 'limpieza' })], bad, bad, bad])
  assert.equal(pending.result, 'revisar')
  assert.equal(pending.reviewKind, 'verification')

  const fine = await runWith('contable', { desde: '2026-11-01', hasta: '2026-11-30' }, [
    [call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })],
    { resumen: 'ok', ingresos: 1, impuestos: 1, pedidos: 1, alertas: [], recomendaciones: [] },
  ])
  assert.equal(fine.result, 'ok')
  assert.equal(fine.reviewKind, null)
})

/* ---------- Avisos informativos ---------- */

test('cobros: los avisos (cuentas sin listar, monedas sin convertir) quedan visibles pero ya no piden revisión', async () => {
  const all = await ctx.data.receivables(ctx.now, 5, 50)
  const data = {
    receivables: async () => all.slice(0, 1),
    overdueTotals: async () => [{ currency: 'CRC', balance: '900000.00', accounts: 7 }, { currency: 'EUR', balance: '50.00', accounts: 1 }],
  }
  const reminder = (tono: string) => ({ recordatorios: [{ cuentaId: '21', cliente: 'x', canal: 'whatsapp', tono, mensaje: 'Su saldo pendiente es ₡150 000,00' }], totalVencidoCRC: 0, resumen: '' })
  // La cuenta 21 lleva 54 días: el tono correcto es firme, y eso sí pide aprobación.
  const firm = await runWith('cobros', { limite: 1 }, [[call('cuentas_por_cobrar', { diasPorVencer: 5, limite: 1 })], reminder('firme')], data)
  assert.equal(firm.result, 'revisar')
  assert.equal(firm.reviewKind, 'approval')
  assert.match(firm.reviewReason ?? '', /tono firme/)
  assert.match((firm.output?.avisos as string[]).join('|'), /8 cuentas vencidas/)

  // Sin tono firme, los mismos avisos no frenan el resultado.
  const recent = all.filter((a) => a.daysOverdue > 0 && a.daysOverdue < 30).slice(0, 1)
  assert.ok(recent.length, 'hay una cuenta con poco atraso en los datos de prueba')
  const calm = await runWith('cobros', { limite: 1 }, [
    [call('cuentas_por_cobrar', { diasPorVencer: 5, limite: 1 })],
    { recordatorios: [{ cuentaId: recent[0]!.id, cliente: 'x', canal: recent[0]!.hasPhone ? 'whatsapp' : 'correo', tono: 'amable', mensaje: `Su saldo es ${recent[0]!.balance}` }], totalVencidoCRC: 0, resumen: '' },
  ], { ...data, receivables: async () => recent })
  assert.equal(calm.result, 'ok', calm.reviewReason ?? calm.error ?? '')
  assert.ok((calm.output?.avisos as string[]).length > 0, 'los avisos siguen en la salida')
})

test('contable: las alertas de la IA quedan visibles sin pedir revisión; las del código (datos recortados) sí', async () => {
  const report = { resumen: 'ok', ingresos: 1, impuestos: 1, pedidos: 1, alertas: ['Hay 2 pedidos pendientes de cobro'], recomendaciones: [] }
  const sales = [call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })]
  const fromAi = await runWith('contable', { desde: '2026-11-01', hasta: '2026-11-30' }, [sales, report])
  assert.equal(fromAi.result, 'ok')
  assert.deepEqual(fromAi.output?.alertas, ['Hay 2 pedidos pendientes de cobro'])
  assert.deepEqual(fromAi.output?.alertasSistema, [])

  const summary = await ctx.data.salesSummary(new Date(), new Date())
  const truncated = await runWith('contable', { desde: '2026-11-01', hasta: '2026-11-30' }, [sales, report], {
    salesSummary: async () => ({ ...summary, truncated: true }),
  })
  assert.equal(truncated.result, 'revisar')
  assert.equal(truncated.reviewKind, 'approval')
  assert.match(truncated.reviewReason ?? '', /más pedidos de los que se pudieron sumar/)
  assert.equal((truncated.output?.alertas as string[]).length, 2)
})

test('inventario: lo que se agota en 3 días o menos va en «urgentes» y en el resumen, sin pedir revisión', async () => {
  const movement = await ctx.data.productMovement(new Date(), new Date())
  // Café: 60 vendidos en 30 días = 2/día; con 4 en bodega quedan 2 días.
  const data = { productMovement: async () => movement.map((p) => (p.sku === 'CAF-1' ? { ...p, stock: 4 } : p)) }
  const outcome = await runWith('inventario', { dias: 30, diasCobertura: 15 }, [
    [call('movimiento_inventario', { desde: '2026-10-26', hasta: '2026-11-24' })],
    { reponer: [], sinMovimiento: [], resumen: 'Reponer café.' },
  ], data)
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.reviewKind, null)
  assert.deepEqual((outcome.output?.urgentes as Array<{ sku: string; diasRestantes: number }>).map((p) => [p.sku, p.diasRestantes]), [['CAF-1', 2]])
  assert.match(String(outcome.output?.resumen), /^Urgente: Café 1 kg se agota en 3 días o menos\. Reponer café\./)
})
