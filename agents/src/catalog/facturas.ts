import { cents } from '../core/checks.js'
import { asObject, clip, optionalText, rejectImages, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { tipoCambio } from './tools.js'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const digitsOnly = (value: unknown) => (typeof value === 'string' ? value.replace(/\D/g, '') : value)

/** Agente 1: lee el texto de un correo (o el XML de la factura electrónica) y extrae sus datos. */
export const facturas: AgentDefinition = {
  code: 'facturas',
  slug: 'invoices',
  name: 'Lector de facturas por correo',
  area: 'Contabilidad',
  description: 'Extrae proveedor, número, clave, fecha, líneas e impuestos de una factura recibida por correo y revisa que los montos cuadren.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: {
    remitente: 'facturacion@proveedor.cr',
    correo: 'Factura electrónica 00100001010000000123 de Distribuidora Sol S.A. ... Subtotal 10000, IVA 13% 1300, Total 11300',
  },
  parseInput(raw) {
    const body = asObject(raw)
    rejectImages(body, 'Envíe el texto del correo o el XML de la factura electrónica en "correo".')
    return {
      correo: text(body.correo, 'el texto del correo o de la factura', { max: 20_000, min: 20 }),
      remitente: optionalText(body.remitente, 'el remitente', { max: 254 }),
    }
  },
  // Del remitente se guarda solo el dominio (el buzón puede ser de una persona).
  summarize: (input) => {
    const domain = typeof input.remitente === 'string' && input.remitente.includes('@') ? `@${input.remitente.split('@').pop()}` : null
    return clip(`Correo de ${domain ?? 'remitente sin indicar'} (${String(input.correo).length} caracteres)`)
  },
  instructions: [
    'Tu tarea: leer el correo o la factura electrónica de Costa Rica y extraer sus datos con exactitud.',
    'La clave de Hacienda tiene 50 dígitos y el consecutivo 20 dígitos. Copia los números tal como aparecen.',
    'Si el texto no es una factura, entrega esFactura = false, montos en 0, listas vacías y explica en observaciones.',
    'No corrijas montos: si no cuadran, cópialos como vienen y anótalo en observaciones.',
    'moneda es el código de 3 letras (CRC, USD, EUR). Si la factura viene en dólares, consulta tipo_cambio y anota en observaciones el total aproximado en colones.',
  ].join('\n'),
  tools: [tipoCambio],
  output: s.object({
    esFactura: s.boolean(),
    proveedor: s.object({ nombre: s.nullableString(), identificacion: s.nullableString('Cédula física o jurídica') }),
    numero: s.nullableString('Consecutivo de la factura'),
    clave: s.nullableString('Clave numérica de Hacienda'),
    fecha: s.nullableString('AAAA-MM-DD'),
    moneda: s.string('CRC, USD...'),
    lineas: s.array(
      s.object({ descripcion: s.string(), cantidad: s.number(), precioUnitario: s.number(), total: s.number() }),
    ),
    subtotal: s.number(),
    impuesto: s.number(),
    total: s.number(),
    observaciones: s.string(),
  }),
  verify(output, memory) {
    const problems: string[] = []
    if (output.fecha !== null && (typeof output.fecha !== 'string' || !ISO_DATE.test(output.fecha))) problems.push('fecha debe ser AAAA-MM-DD o null')
    if (!/^[A-Za-z]{3}$/.test(String(output.moneda))) problems.push('moneda debe ser un código de 3 letras (CRC, USD...)')
    if ([output.subtotal, output.impuesto, output.total].some((n) => Number(n) < 0)) problems.push('los montos no pueden ser negativos')
    if (output.esFactura && String(output.moneda).toUpperCase() === 'USD' && memory.results('tipo_cambio').length === 0) {
      problems.push('La factura está en dólares: consulta tipo_cambio y anota el total aproximado en colones')
    }
    return problems
  },
  finalize(output) {
    // La clave y el consecutivo a veces vienen con espacios o guiones: se dejan solo los dígitos.
    const clave = digitsOnly(output.clave)
    const numero = digitsOnly(output.numero)
    return {
      ...output,
      clave: typeof clave === 'string' && clave.length === 50 ? clave : output.clave,
      numero: typeof numero === 'string' && numero.length === 20 ? numero : output.numero,
      moneda: String(output.moneda).toUpperCase(),
    }
  },
  review(output) {
    if (!output.esFactura) return 'El correo no parece una factura'
    if (!output.numero) return 'No se encontró el número de la factura'
    if (Math.abs(cents(output.subtotal) + cents(output.impuesto) - cents(output.total)) > 1) {
      return 'Subtotal más impuesto no coincide con el total'
    }
    const lines = output.lineas as Array<{ total: number }>
    if (lines.length && Math.abs(lines.reduce((sum, line) => sum + cents(line.total), 0) - cents(output.subtotal)) > 1) {
      return 'La suma de las líneas no coincide con el subtotal'
    }
    if (typeof output.clave === 'string' && !/^\d{50}$/.test(output.clave)) return 'La clave de Hacienda no tiene 50 dígitos'
    return null
  },
}
