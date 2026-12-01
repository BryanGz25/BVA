import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findAgent, runAgent, type AgentOutput, type RunOutcome } from '../src/index.js'
import { call, calls, clock, ctx, final, reply, scriptedLlm, type Call } from './fixtures.js'

/**
 * Un escenario por agente con datos realistas: la IA simulada usa las herramientas y entrega.
 * En "corrige" la IA se equivoca primero (ids inventados, cuentas mal hechas) y el agente la obliga
 * a corregir: así se prueba que ningún dato inventado llega al cliente.
 */
async function run(code: string, input: Record<string, unknown>, script: Array<Call[] | AgentOutput>) {
  const agent = findAgent(code)!
  const responses = script.map((step) => (Array.isArray(step) ? reply(step) : final(step)))
  const llm = scriptedLlm(responses)
  const outcome = await runAgent(agent, agent.parseInput(input, clock), ctx, llm.llm)
  return { outcome, ...llm }
}
const ok = (o: RunOutcome) => assert.ok(o.result === 'ok' || o.result === 'revisar', `${o.result}: ${o.error ?? ''}`)

/* ---------- Los nueve del anteproyecto ---------- */

test('facturas: en dólares exige tipo de cambio y limpia clave y consecutivo', async () => {
  const usd = {
    esFactura: true, proveedor: { nombre: 'Proveedor', identificacion: null }, numero: '001-00001-01-0000000123',
    clave: '50624112600310112345600100001010000000123100000001'.replace(/(\d{10})/g, '$1 ').trim(), fecha: '2026-11-20', moneda: 'usd',
    lineas: [], subtotal: 100, impuesto: 13, total: 113, observaciones: '',
  }
  const { outcome, requests } = await run('facturas', { correo: 'Invoice in USD, total 113 dollars, Proveedor S.A.' }, [usd, [call('tipo_cambio', {})], usd])
  assert.match(String(requests[1].messages.at(-1)?.content), /tipo_cambio/)
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.output?.moneda, 'USD')
  assert.equal(outcome.output?.numero, '00100001010000000123')
  assert.match(String(outcome.output?.clave), /^\d{50}$/)
})

test('rag: las fuentes deben existir en el catálogo', async () => {
  const { outcome } = await run('rag', { pregunta: '¿Precio de limpieza?' }, [
    [call('buscar_catalogo', { consulta: 'limpieza' })],
    { respuesta: 'Cuesta ₡25 000', fuentes: ['Blanqueamiento'], sinInformacion: false },
    { respuesta: 'Cuesta ₡25 000 y dura 45 min', fuentes: ['Limpieza dental'], sinInformacion: false },
  ])
  assert.equal(outcome.result, 'ok')
  assert.deepEqual(outcome.output?.fuentes, ['Limpieza dental'])
})

test('multimedia: video corto exige guion; hashtags limpios; siempre a aprobación', async () => {
  const piece = { titulo: '2x1', texto: 'Diciembre feliz', guion: null, llamadoAccion: 'Escríbanos', promptImagen: 'Familia sonriendo', hashtags: ['salud dental', '#salud dental', 'CR'] }
  const { outcome } = await run('multimedia', { objetivo: 'Promo de diciembre', formato: 'video_corto' }, [piece, { ...piece, guion: 'Escena 1...' }])
  assert.equal(outcome.result, 'revisar')
  assert.deepEqual(outcome.output?.hashtags, ['#saluddental', '#CR'])
})

test('contable: el periodo debe ser el pedido y los montos salen de la base', async () => {
  const report = { resumen: 'ok', ingresos: 1, impuestos: 1, pedidos: 1, alertas: [], recomendaciones: [] }
  const { outcome } = await run('contable', { desde: '2026-11-01', hasta: '2026-11-30' }, [
    [call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-15' })],
    report,
    [call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })],
    report,
  ])
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.output?.ingresos, 113)
})

test('rrhh: un despido siempre pasa por abogado aunque la IA no lo marque', async () => {
  const { outcome } = await run('rrhh', { consulta: '¿Cómo hago un despido con responsabilidad patronal?' }, [
    { respuesta: 'Debe pagar preaviso, cesantía, vacaciones y aguinaldo proporcionales.', articulos: ['Código de Trabajo, art. 28'], accionesSugeridas: [], requiereAbogado: false },
  ])
  assert.equal(outcome.result, 'revisar')
  assert.equal(outcome.output?.requiereAbogado, true)
  assert.match(outcome.reviewReason ?? '', /abogado/)

  // Aunque el tema no sea delicado, la orientación laboral nunca sale sin revisión humana.
  const simple = await run('rrhh', { consulta: '¿Cuántos días de vacaciones corresponden por año?' }, [
    { respuesta: 'Corresponden dos semanas por cada 50 semanas de trabajo continuo.', articulos: ['Código de Trabajo, art. 153'], accionesSugeridas: [], requiereAbogado: false },
  ])
  assert.equal(simple.outcome.result, 'revisar')
  assert.equal(simple.outcome.output?.requiereAbogado, false)
  assert.match(simple.outcome.reviewReason ?? '', /confirmar los artículos/)
})

test('atención: el prospecto debe ser el registrado y las quejas se escalan', async () => {
  const { outcome } = await run('atencion', { mensaje: 'Quiero comprar, soy Laura', canal: 'whatsapp' }, [
    [call('registrar_prospecto', { nombre: 'Laura', origen: 'whatsapp' })],
    { respuesta: 'Con gusto', intencion: 'compra', escalar: false, motivoEscalamiento: null, prospectoId: '123' },
    { respuesta: 'Con gusto', intencion: 'compra', escalar: false, motivoEscalamiento: 'x', prospectoId: '9' },
  ])
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.output?.prospectoId, '9')
  assert.equal(outcome.output?.motivoEscalamiento, null)

  const complaint = await run('atencion', { mensaje: 'Pésimo servicio' }, [
    { respuesta: 'Lo sentimos', intencion: 'queja', escalar: false, motivoEscalamiento: null, prospectoId: null },
    { respuesta: 'Lo sentimos, una persona le escribirá', intencion: 'queja', escalar: true, motivoEscalamiento: 'Queja de servicio', prospectoId: null },
  ])
  assert.equal(complaint.outcome.result, 'revisar')
})

test('analista: no responde sin datos ni fuera del rango', async () => {
  const answer = { resumen: 'Subió', metricas: [{ nombre: 'Ventas', valor: '₡113' }], hallazgos: [], recomendaciones: [] }
  const { outcome, requests } = await run('analista', { pregunta: '¿Cómo vamos?', desde: '2026-10-01', hasta: '2026-11-30' }, [
    answer,
    [call('resumen_ventas', { desde: '2026-01-01', hasta: '2026-11-30' })],
    answer,
    [call('resumen_ventas', { desde: '2026-10-01', hasta: '2026-10-31' }), call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })],
    answer,
  ])
  ok(outcome)
  assert.match(String(requests[3].messages.at(-1)?.content), /fuera del rango/)
})

test('cumplimiento: datos de salud siempre requieren revisión legal', async () => {
  const { outcome } = await run('cumplimiento', { consulta: '¿Podemos guardar datos de pacientes en WhatsApp?' }, [
    { respuesta: 'Necesita consentimiento informado y medidas de seguridad.', riesgos: [], referencias: [], requiereRevisionLegal: false },
  ])
  assert.equal(outcome.result, 'revisar')
  assert.equal(outcome.output?.requiereRevisionLegal, true)
})

test('redes: cantidad exacta por red, solo las redes pedidas y X dentro de 280', async () => {
  const post = (red: string, texto = 'Hola') => ({ red, texto, hashtags: ['promo'], horaSugerida: 'lunes 18:00', ideaVisual: 'Foto' })
  const { outcome } = await run('redes', { tema: 'Navidad', redes: ['x', 'instagram'], cantidad: 1 }, [
    { publicaciones: [post('x', 'a'.repeat(300)), post('facebook')] },
    { publicaciones: [post('x'), post('instagram')] },
  ])
  assert.equal(outcome.result, 'revisar')
  assert.deepEqual((outcome.output?.publicaciones as Array<{ hashtags: string[] }>)[0].hashtags, ['#promo'])
})

/* ---------- Cartera nueva ---------- */

test('citas: cubre cada cita pendiente una vez y el teléfono sale de la base', async () => {
  const { outcome } = await run('citas', {}, [
    [call('citas_del_dia', { fecha: '2026-11-25' })],
    { mensajes: [{ citaId: '1', cliente: 'L', telefono: '+50600000000', mensaje: 'Hola' }, { citaId: '3', cliente: 'Eva', telefono: '1', mensaje: 'x' }], sinContacto: [], resumen: '' },
    { mensajes: [{ citaId: '1', cliente: 'L', telefono: '+50600000000', mensaje: 'Hola Laura' }], sinContacto: [{ citaId: '2', cliente: 'P' }], resumen: '2 citas' },
  ])
  assert.equal(outcome.result, 'revisar') // Pedro no tiene teléfono
  const [message] = outcome.output?.mensajes as Array<{ cliente: string; telefono: string }>
  assert.deepEqual([message.cliente, message.telefono], ['Laura Mora', '+50688881234'])
})

test('ventas: incluye todos los prospectos, sin inventar, ordenados por prioridad', async () => {
  const follow = (id: string, prioridad: string) => ({ prospectoId: id, nombre: 'x', prioridad, siguientePaso: 'Llamar', mensaje: 'Hola' })
  const { outcome } = await run('ventas', {}, [
    [call('prospectos_estancados', { dias: 7, limite: 10 })],
    { seguimientos: [follow('7', 'alta'), follow('99', 'baja')], resumen: '' },
    { seguimientos: [follow('8', 'baja'), follow('7', 'alta')], resumen: '2 prospectos' },
  ])
  assert.equal(outcome.result, 'ok')
  assert.deepEqual((outcome.output?.seguimientos as Array<{ prospectoId: string; nombre: string }>).map((f) => [f.prospectoId, f.nombre]), [
    ['7', 'Marta Quesada'],
    ['8', 'José Brenes'],
  ])
})

test('inventario: las cifras se calculan en código aunque la IA se equivoque', async () => {
  const { outcome } = await run('inventario', { dias: 30, diasCobertura: 15 }, [
    [call('movimiento_inventario', { desde: '2026-10-26', hasta: '2026-11-24' })],
    { reponer: [{ sku: 'X', producto: 'Inventado', existencias: 1, ventaDiaria: 9, diasRestantes: 9, cantidadSugerida: 9 }], sinMovimiento: [], resumen: 'Reponer café' },
  ])
  // Café: 60 vendidos / 30 días = 2/día; 10 en bodega = 5 días; sugerido 2×15−10 = 20.
  assert.deepEqual(outcome.output?.reponer, [{ sku: 'CAF-1', producto: 'Café 1 kg', existencias: 10, ventaDiaria: 2, diasRestantes: 5, cantidadSugerida: 20 }])
  assert.deepEqual(outcome.output?.sinMovimiento, [{ sku: 'TAZ-1', producto: 'Taza', existencias: 40 }])
  assert.equal(outcome.result, 'ok')
})

test('reservas: todas las propiedades, con la ocupación real', async () => {
  const { outcome } = await run('reservas', { desde: '2026-12-01', hasta: '2026-12-31', lugar: 'La Fortuna' }, [
    [call('ocupacion', { desde: '2026-12-01', hasta: '2026-12-31' }), call('clima', { lugar: 'La Fortuna', dias: 3 })],
    { resumen: '', propiedades: [{ nombre: 'Cabina Volcán', ocupacion: 99, comentario: 'Bien' }], huecos: [], promociones: [] },
    { resumen: 'Río flojo', propiedades: [{ nombre: 'Cabina Volcán', ocupacion: 99, comentario: 'Bien' }, { nombre: 'Cabina Río', ocupacion: 0, comentario: 'Baja' }], huecos: ['Semana 2'], promociones: [] },
  ])
  assert.equal(outcome.result, 'ok')
  assert.deepEqual((outcome.output?.propiedades as Array<{ ocupacion: number }>).map((p) => p.ocupacion), [64.5, 16.1])
  assert.ok(calls.includes('weather:La Fortuna:3'))
})

test('logística: rechaza camiones en taller, sobrecarga y licencias vencidas; recalcula la carga', async () => {
  const route = (camion: string, conductor: string, despachos: string[]) => ({ camion, conductor, despachos, cargaKg: 0, observaciones: '' })
  const { outcome, requests } = await run('logistica', { fecha: '2026-11-25' }, [
    [call('despachos_del_dia', { fecha: '2026-11-25' }), call('flota', {})],
    { rutas: [route('C-333333', 'Licencia Vencida', ['11', '12', '13', '14'])], sinAsignar: [], alertas: [], resumen: '' },
    { rutas: [route('C-222222', 'Carlos Mora', ['11', '12']), route('C-111111', 'Carlos Mora', ['13'])], sinAsignar: [], alertas: [], resumen: '' },
    { rutas: [route('C-111111', 'Carlos Mora', ['11', '12']), route('C-222222', 'Luis Jiménez', ['13'])], sinAsignar: [], alertas: [], resumen: 'Dos rutas' },
  ])
  const firstProblems = String(requests[2].messages.at(-1)?.content)
  assert.match(firstProblems, /C-333333 no existe o no está disponible/)
  assert.match(firstProblems, /licencia vencida/)
  assert.match(firstProblems, /no existen o no están pendientes: 14/)
  assert.match(String(requests[3].messages.at(-1)?.content), /2700 kg y su capacidad es 1000 kg/)
  assert.equal(outcome.result, 'ok')
  assert.deepEqual((outcome.output?.rutas as Array<{ cargaKg: number }>).map((r) => r.cargaKg), [2700, 900])
})

test('cobros: tono y canal según los datos, dólares convertidos y total calculado en código', async () => {
  const r = (cuentaId: string, canal: string, tono: string) => ({ cuentaId, cliente: 'x', canal, tono, mensaje: 'Recordatorio' })
  const all = [r('21', 'whatsapp', 'firme'), r('22', 'correo', 'amable'), r('23', 'llamada', 'amable'), r('24', 'whatsapp', 'amable')]
  const { outcome, requests } = await run('cobros', {}, [
    [call('cuentas_por_cobrar', { diasPorVencer: 5, limite: 20 })],
    { recordatorios: [r('21', 'whatsapp', 'amable'), r('22', 'whatsapp', 'amable')], totalVencidoCRC: 1, resumen: '' },
    [call('tipo_cambio', {})],
    { recordatorios: all, totalVencidoCRC: 1, resumen: '4 cuentas' },
  ])
  const problems = String(requests[2].messages.at(-1)?.content)
  assert.match(problems, /21 lleva 54 días de atraso: tono firme/)
  assert.match(problems, /22 debe ir por correo/)
  assert.match(problems, /Faltan recordatorios para: 23, 24/)
  assert.match(problems, /tipo_cambio/)
  assert.equal(outcome.result, 'revisar') // hay tono firme
  // 150 000 + 40 000 + 100 USD × 445,20 (la de -3 días aún no vence).
  assert.equal(outcome.output?.totalVencidoCRC, 234520)
})

test('seguimiento: todas las empresas, sin inventar; suscripción vencida siempre es riesgo alto', async () => {
  const c = (empresa: string, riesgo: string) => ({ empresa, riesgo, motivo: 'm', accion: 'a' })
  const input = findAgent('seguimiento')!.parseInput({}, clock)
  const { outcome } = await run('seguimiento', {}, [
    [call('estado_clientes', { desde: input.desde, hasta: input.hasta })],
    { clientes: [c('Tienda Sol', 'bajo'), c('Clínica Vida', 'bajo')], resumen: 'Todo bien' },
  ])
  assert.equal(outcome.result, 'ok')
  assert.deepEqual((outcome.output?.clientes as Array<{ empresa: string; riesgo: string }>).map((x) => [x.empresa, x.riesgo]), [
    ['Clínica Vida', 'alto'],
    ['Tienda Sol', 'bajo'],
  ])
})
