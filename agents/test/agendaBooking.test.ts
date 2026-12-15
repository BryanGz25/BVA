import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FINAL_TOOL, findAgent, runAgent, type AgentContext } from '../src/index.js'
import { call, calls, clock, ctx, final, reply, scriptedLlm } from './fixtures.js'

/**
 * Paso 5b: el agente de atención agenda, mueve y cancela. Solo con los huecos y las citas que vio en
 * esta misma ejecución, con el número verificado del chat, y la hora escrita es la de la herramienta.
 */
const atencion = findAgent('atencion')!
const withAgenda: AgentContext = { ...ctx, capabilities: { agenda: true } }
const verified = (mensaje: string, telefono = '+50677776666') => atencion.parseInput({ mensaje, canal: 'whatsapp', contactoVerificado: { telefono } }, clock)
/** Laura Mora, la clienta de los datos de ejemplo (id 1). */
const LAURA = '+50688881234'
const answer = (respuesta: string, extra: Record<string, unknown> = {}) => ({ respuesta, intencion: 'cita', escalar: false, motivoEscalamiento: null, prospectoId: null, ...extra })
const toolNames = (request: { tools?: Array<{ function: { name: string } }> }) => (request.tools ?? []).map((t) => t.function.name)
const toolReplies = (request: { messages: Array<{ role: string; content?: unknown }> }) => request.messages.filter((m) => m.role === 'tool').map((m) => String(m.content))

test('IA simulada que agenda: consulta huecos, agenda con el número verificado y dice la hora exacta', async () => {
  calls.length = 0
  const llm = scriptedLlm([
    reply([call('disponibilidad', { servicio: 'Limpieza dental', desde: null, hasta: null, profesional: null })]),
    reply([call('agendar_cita', { slotId: 'slot-1', nombre: 'Marta Solano', nota: 'Limpieza' })]),
    final(answer('Listo, Marta: su cita quedó agendada el jueves 26 a las 09:00.')),
  ])
  const outcome = await runAgent(atencion, verified('Quiero una limpieza, soy Marta'), withAgenda, llm.llm)
  assert.equal(outcome.result, 'ok', outcome.reviewReason ?? outcome.error ?? '')
  assert.ok(toolNames(llm.requests[0]).includes('agendar_cita'))
  // El teléfono es el verificado del chat, nunca uno que escriba la IA.
  assert.ok(calls.includes('bookAppointment:slot-1:+50677776666:Marta Solano'))
  assert.deepEqual(outcome.effects?.map((e) => e.tool), ['agendar_cita'])
})

test('sin agenda (sin horario o sin módulo) no aparecen las herramientas: sigue la regla del paso 4', async () => {
  const llm = scriptedLlm([final(answer('Con gusto; una persona de la empresa le confirma el horario.'))])
  await runAgent(atencion, verified('Quiero una cita'), ctx, llm.llm)
  const names = toolNames(llm.requests[0])
  for (const name of ['disponibilidad', 'agendar_cita', 'reprogramar_cita', 'cancelar_cita']) assert.ok(!names.includes(name), name)
  assert.ok(names.includes('registrar_prospecto'))
})

test('verificación: un slotId inventado no agenda y no se puede dar la cita por agendada', async () => {
  calls.length = 0
  const llm = scriptedLlm([
    reply([call('agendar_cita', { slotId: 'slot-que-invento', nombre: 'Marta', nota: null })]),
    final(answer('Listo, su cita quedó agendada mañana a las 09:00.')),
    final(answer('Listo, su cita quedó agendada mañana a las 09:00.')),
    final(answer('Listo, su cita quedó agendada mañana a las 09:00.')),
  ])
  const outcome = await runAgent(atencion, verified('Agéndame mañana a las 9'), withAgenda, llm.llm)
  assert.match(toolReplies(llm.requests[1])[0]!, /no salió de disponibilidad/)
  assert.ok(!calls.some((c) => c.startsWith('bookAppointment')), 'el puerto nunca recibió el hueco inventado')
  assert.equal(outcome.result, 'revisar')
  assert.match(outcome.reviewReason ?? '', /agendada|disponibilidad|09:00/)
})

test('verificación: la hora escrita debe ser la horaLocal del hueco agendado', async () => {
  const llm = scriptedLlm([
    reply([call('disponibilidad', { servicio: 'Limpieza dental', desde: null, hasta: null, profesional: null })]),
    reply([call('agendar_cita', { slotId: 'slot-1', nombre: 'Marta', nota: null })]),
    final(answer('Listo: su cita quedó agendada a las 10:00.')),
    final(answer('Listo: su cita quedó agendada a las 09:00.')),
  ])
  const outcome = await runAgent(atencion, verified('Una limpieza, por favor'), withAgenda, llm.llm)
  assert.equal(outcome.result, 'ok')
  // La primera respuesta (10:00) se devolvió para corregir.
  assert.match(String(llm.requests[3]!.messages.at(-1)?.content), /10:00/)
})

test('verificación: sin contacto verificado no se agenda (la herramienta lo rechaza)', async () => {
  calls.length = 0
  const input = atencion.parseInput({ mensaje: 'Quiero una cita, mi número es 8888-1234', canal: 'web' }, clock)
  const llm = scriptedLlm([
    reply([call('disponibilidad', { servicio: 'Limpieza dental', desde: null, hasta: null, profesional: null })]),
    reply([call('agendar_cita', { slotId: 'slot-1', nombre: 'Marta', nota: null })]),
    // Sin número verificado rige la regla del paso 4: se registra el prospecto y una persona confirma.
    reply([call('registrar_prospecto', { nombre: 'Marta', correo: null, telefono: null, origen: 'web', nota: 'Limpieza, jueves 09:00' })]),
    final(answer('Tenemos libre el jueves 26 a las 09:00 o a las 10:30; una persona de la empresa se lo confirma.', { prospectoId: '9' })),
  ])
  const outcome = await runAgent(atencion, input, withAgenda, llm.llm)
  assert.match(toolReplies(llm.requests[2]).at(-1)!, /número verificado/)
  assert.ok(!calls.some((c) => c.startsWith('bookAppointment')))
  assert.equal(outcome.result, 'ok')
})

test('con agenda, una petición de cita sin huecos ni cita agendada se devuelve para corregir', async () => {
  const llm = scriptedLlm([
    final(answer('Claro, con gusto le ayudamos con su cita.')),
    final(answer('Claro, con gusto le ayudamos con su cita.')),
    final(answer('Claro, con gusto le ayudamos con su cita.')),
  ])
  const outcome = await runAgent(atencion, verified('Quiero una cita'), withAgenda, llm.llm)
  assert.equal(outcome.result, 'revisar')
  assert.match(outcome.reviewReason ?? '', /consulta disponibilidad/)
})

test('mover y cancelar: solo citas de citas_de_cliente en esta ejecución; con poco margen se escala', async () => {
  calls.length = 0
  const llm = scriptedLlm([
    reply([call('cancelar_cita', { citaId: '50', motivo: null })]),
    reply([call('citas_de_cliente', { clienteId: null, dias: 30 }), call('disponibilidad', { servicio: 'Limpieza dental', desde: null, hasta: null, profesional: null })]),
    reply([call('reprogramar_cita', { citaId: '50', slotId: 'slot-2' })]),
    final(answer('Listo: movimos su cita al jueves 26 a las 10:30.')),
  ])
  const outcome = await runAgent(atencion, verified('Muévame la cita', LAURA), withAgenda, llm.llm)
  assert.match(toolReplies(llm.requests[1])[0]!, /no salió de citas_de_cliente/)
  // Los clientes salen del número verificado (Laura, id 1 en los datos de ejemplo), no de la IA.
  assert.ok(calls.includes('rescheduleAppointment:1:50:slot-2'))
  assert.equal(outcome.result, 'ok', outcome.reviewReason ?? '')

  const scoped: AgentContext = {
    ...withAgenda,
    data: { ...withAgenda.data, cancelAppointment: async () => ({ hecho: false, requierePersona: true, motivo: 'Faltan menos de 24 horas para la cita', cita: null }) },
  }
  const late = scriptedLlm([
    reply([call('citas_de_cliente', { clienteId: null, dias: 30 })]),
    reply([call('cancelar_cita', { citaId: '50', motivo: null })]),
    final(answer('Listo, la cancelamos.')),
    final(answer('Una persona de la empresa le ayuda con el cambio.', { escalar: true, motivoEscalamiento: 'Faltan menos de 24 horas para la cita' })),
  ])
  const escalated = await runAgent(atencion, verified('Cancélame la cita', LAURA), scoped, late.llm)
  assert.equal(escalated.output?.escalar, true, `${escalated.result} ${escalated.error} ${escalated.reviewReason} ${toolReplies(late.requests.at(-1)!).join(' | ')}`)
  assert.match(String(late.requests[3]!.messages.at(-1)?.content), /lo hace una persona/)
})

test('las herramientas de agenda no se ofrecen al motor sin la capacidad, aunque estén en la lista', () => {
  for (const name of ['agendar_cita', 'reprogramar_cita', 'cancelar_cita']) {
    assert.equal(atencion.tools.find((t) => t.name === name)?.requires, 'agenda', name)
  }
  assert.ok(atencion.tools.some((t) => t.name === FINAL_TOOL) === false)
})

test('citas de las 17:00: ni las «por aprobar» ni las que el bot agendó hace poco reciben confirmación', async () => {
  const citas = findAgent('citas')!
  const base = { endsAt: '2026-11-25T15:30:00.000Z', status: 'scheduled', service: 'Limpieza', staff: null, phone: '+50688881234' }
  const day = [
    { ...base, id: '1', startsAt: '2026-11-25T15:00:00.000Z', customer: 'Laura Mora' },
    { ...base, id: '2', startsAt: '2026-11-25T16:00:00.000Z', customer: 'Rosa Vega', porAprobar: true },
    { ...base, id: '3', startsAt: '2026-11-25T17:00:00.000Z', customer: 'Carla Jiménez', recienAgendada: true },
  ]
  const message = (citaId: string, hora: string) => ({ citaId, cliente: 'x', telefono: '+50688881234', mensaje: `Le recordamos su cita mañana a las ${hora}.` })
  const llm = scriptedLlm([
    reply([call('citas_del_dia', { fecha: '2026-11-25' })]),
    // La IA intenta confirmar también la 2 y la 3: la verificación lo rechaza y, aun así, el código las quita.
    final({ mensajes: [message('1', '09:00'), message('2', '10:00'), message('3', '11:00')], sinContacto: [], resumen: '' }),
    final({ mensajes: [message('1', '09:00')], sinContacto: [], resumen: '1 cita' }),
  ])
  const outcome = await runAgent(citas, citas.parseInput({}, clock), { ...ctx, data: { ...ctx.data, appointmentsBetween: async () => day } }, llm.llm)
  assert.equal(outcome.result, 'ok', `${outcome.error} ${String(llm.requests.at(-1)!.messages.at(-1)?.content)}`)
  assert.match(String(llm.requests[2]!.messages.at(-1)?.content), /no existen o no están en scheduled: 2, 3/)
  assert.deepEqual((outcome.output?.mensajes as Array<{ citaId: string }>).map((m) => m.citaId), ['1'])
})
