import type { ChatMessage, ChatRequest, LlmClient, LlmResponse } from 'bva-agents'

/**
 * IA simulada que TRABAJA con los datos, para probar los 6 agentes listos para el panel (citas, redes,
 * multimedia, rag, cobros e inventario) sin gastar tokens: primero llama a las herramientas del agente
 * y después arma el resultado con lo que le devolvieron, como lo haría el modelo real. Así se prueba
 * todo lo demás de verdad: ruta, licencia, puerto de datos, herramientas, revisión en código y bitácora.
 */

export type Json = Record<string, unknown>
type Call = { name: string; args: Json }
/** Lo que devolvió buscar_catalogo: `{ resultados, coincidencias, catalogoVacio }` (o una lista, formato viejo). */
const catalog = (results: Map<string, unknown>): Json[] | undefined => {
  const found = results.get('buscar_catalogo') as Json[] | { resultados?: Json[] } | undefined
  if (found === undefined) return undefined
  return Array.isArray(found) ? found : (found.resultados ?? [])
}

/** Lo que va entre <datos>…</datos>, ya como objeto. */
const unwrap = (content: string): unknown => JSON.parse(content.replace(/^<datos>|<\/datos>$/g, '').replace(/\\u003c/g, '<'))

/** Entrada de la tarea y resultados de herramientas que la IA ya tiene en la conversación. */
function readConversation(messages: ChatMessage[]) {
  const first = messages.find((msg) => msg.role === 'user')
  const input = unwrap(String(first?.content ?? '').slice(String(first?.content ?? '').indexOf('<datos>'))) as Json
  const names = new Map<string, string>()
  const results = new Map<string, unknown>()
  for (const msg of messages) {
    if (msg.role === 'assistant') for (const call of msg.tool_calls ?? []) names.set(call.id, call.function.name)
    if (msg.role === 'tool' && msg.content.startsWith('<datos>')) results.set(names.get(msg.tool_call_id) ?? '', unwrap(msg.content))
  }
  return { input, results }
}

type Step = (input: Json, results: Map<string, unknown>) => Call[] | Json

/** Cómo trabaja cada agente: primero pide sus datos, luego entrega con lo que recibió. */
const STEPS: Record<string, Step> = {
  citas_del_dia(input, results) {
    const rows = results.get('citas_del_dia') as Array<Json> | undefined
    if (!rows) return [{ name: 'citas_del_dia', args: { fecha: input.fecha } }]
    const pending = rows.filter((a) => a.status === 'scheduled')
    return {
      mensajes: pending.filter((a) => a.phone).map((a) => ({
        citaId: a.id, cliente: 'X', telefono: 'X',
        mensaje: `Hola ${a.customer}, le recordamos su cita de ${a.service ?? 'su servicio'} a las ${a.horaLocal}. Responda SÍ para confirmar.`,
      })),
      sinContacto: pending.filter((a) => !a.phone).map((a) => ({ citaId: a.id, cliente: 'X' })),
      resumen: `${pending.length} citas por confirmar`,
    }
  },
  cuentas_por_cobrar(input, results) {
    const data = results.get('cuentas_por_cobrar') as { cuentas: Array<Json> } | undefined
    if (!data) return [{ name: 'cuentas_por_cobrar', args: { diasPorVencer: input.diasPorVencer, limite: input.limite } }]
    return {
      recordatorios: data.cuentas.map((c) => ({
        cuentaId: c.id, cliente: 'X',
        canal: c.hasPhone ? 'whatsapp' : c.hasEmail ? 'correo' : 'llamada',
        tono: Number(c.daysOverdue) > 30 ? 'firme' : 'amable',
        mensaje: `Factura ${c.number}: saldo ${c.balance} ${c.currency}, vence ${c.dueDate}. Envíenos el comprobante de SINPE Móvil.`,
      })),
      totalVencidoCRC: 0,
      resumen: `${data.cuentas.length} recordatorios`,
    }
  },
  movimiento_inventario(input, results) {
    if (!results.has('movimiento_inventario')) return [{ name: 'movimiento_inventario', args: { desde: input.desde, hasta: input.hasta } }]
    return { reponer: [], sinMovimiento: [], resumen: 'Reponga primero lo que se agota antes.' }
  },
  rag(input, results) {
    const items = catalog(results)
    // Busca con la palabra más larga de la pregunta, como haría el modelo con una palabra clave.
    const keyword = String(input.pregunta).split(/[^\p{L}]+/u).sort((x, y) => y.length - x.length)[0]
    if (!items) return [{ name: 'buscar_catalogo', args: { consulta: keyword } }]
    const hit = items[0]
    return hit
      ? { respuesta: `${hit.name} cuesta ${hit.price}.`, fuentes: [hit.name], sinInformacion: false }
      : { respuesta: 'No lo encontré en el catálogo.', fuentes: [], sinInformacion: true }
  },
  redes(input, results) {
    const items = catalog(results)
    if (!items) return [{ name: 'buscar_catalogo', args: { consulta: null } }]
    const name = String(items[0]?.name ?? 'nuestros servicios')
    return {
      publicaciones: (input.redes as string[]).flatMap((red) =>
        Array.from({ length: Number(input.cantidad) }, (_, i) => ({
          red, texto: `${name}: ${String(input.tema)} (${i + 1})`, hashtags: ['#CostaRica'], horaSugerida: 'lunes 18:00', ideaVisual: 'Foto del servicio',
        })),
      ),
    }
  },
  multimedia(input, results) {
    const items = catalog(results)
    if (!items) return [{ name: 'buscar_catalogo', args: { consulta: null } }]
    return {
      titulo: String(items[0]?.name ?? 'Promoción'), texto: String(input.objetivo),
      guion: input.formato === 'video_corto' ? 'Escena 1: sonrisa. Escena 2: la clínica. Escena 3: llamado.' : null,
      llamadoAccion: 'Reserve por WhatsApp', promptImagen: 'Familia sonriendo en una clínica luminosa', hashtags: ['sonrisa'],
    }
  },
}

/** Qué agente es: rag, redes y multimedia comparten herramienta, así que se distinguen por la entrada. */
function stepFor(request: ChatRequest, input: Json): Step {
  const tools = request.tools.map((t) => t.function.name)
  if (tools.includes('citas_del_dia')) return STEPS.citas_del_dia
  if (tools.includes('cuentas_por_cobrar')) return STEPS.cuentas_por_cobrar
  if (tools.includes('movimiento_inventario')) return STEPS.movimiento_inventario
  if ('pregunta' in input) return STEPS.rag
  if ('redes' in input) return STEPS.redes
  return STEPS.multimedia
}

let llmCalls = 0
export const workingLlm: LlmClient = {
  async chat(request): Promise<LlmResponse> {
    llmCalls++
    const { input, results } = readConversation(request.messages)
    const step = stepFor(request, input)(input, results)
    const calls: Call[] = Array.isArray(step) ? step : [{ name: 'entregar_resultado', args: step }]
    return {
      message: { content: null, tool_calls: calls.map((c, i) => ({ id: `c${llmCalls}-${i}`, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args) } })) },
      usage: { promptTokens: 200, completionTokens: 80, cacheHitTokens: 0 },
    }
  },
}
