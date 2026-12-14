/**
 * Lee una factura electrónica de Costa Rica (XML de Hacienda, v4.3 o 4.4): proveedor, consecutivo,
 * clave, fecha, moneda, líneas e impuestos. Sin IA y sin dependencias: el formato es fijo. Las firmas y
 * otros bloques se ignoran. Devuelve null si no es un comprobante que se pueda registrar.
 */

export type HaciendaInvoice = {
  key: string
  number: string | null
  issuedOn: string | null
  supplier: string
  supplierId: string | null
  currency: string
  subtotal: number
  tax: number
  total: number
  lines: { descripcion: string; cantidad: number; precioUnitario: number; total: number }[]
}

const ROOTS = /<(?:\w+:)?(FacturaElectronica|TiqueteElectronico|FacturaElectronicaCompra)[\s>]/

/** Contenido del primer elemento `name` (con o sin prefijo de espacio de nombres) dentro de `xml`. */
function tag(xml: string, name: string): string | null {
  const match = xml.match(new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`))
  return match ? match[1]!.trim() : null
}

const all = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'g'))].map((m) => m[1]!)

const decode = (text: string) =>
  text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')

const num = (text: string | null) => {
  const n = Number(text ?? '')
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

export function parseHaciendaXml(xml: string): HaciendaInvoice | null {
  if (!ROOTS.test(xml)) return null
  const key = tag(xml, 'Clave')
  const issuer = tag(xml, 'Emisor')
  const summary = tag(xml, 'ResumenFactura')
  if (!key || !/^\d{50}$/.test(key) || !issuer || !summary) return null
  const supplier = decode(tag(issuer, 'Nombre') ?? '').slice(0, 200)
  if (!supplier) return null
  const identification = tag(issuer, 'Identificacion')
  const currency = (tag(summary, 'CodigoMoneda') ?? 'CRC').toUpperCase().slice(0, 3)
  const tax = num(tag(summary, 'TotalImpuesto'))
  const total = num(tag(summary, 'TotalComprobante'))
  const subtotal = tag(summary, 'TotalVentaNeta') !== null ? num(tag(summary, 'TotalVentaNeta')) : Math.round((total - tax) * 100) / 100
  const lines = all(tag(xml, 'DetalleServicio') ?? '', 'LineaDetalle')
    .slice(0, 200)
    .map((line) => ({
      descripcion: decode(tag(line, 'Detalle') ?? '').slice(0, 200),
      cantidad: num(tag(line, 'Cantidad')),
      precioUnitario: num(tag(line, 'PrecioUnitario')),
      total: num(tag(line, 'MontoTotalLinea')),
    }))
  return {
    key,
    number: tag(xml, 'NumeroConsecutivo'),
    issuedOn: (tag(xml, 'FechaEmision') ?? '').slice(0, 10) || null,
    supplier,
    supplierId: identification ? tag(identification, 'Numero') : null,
    currency: /^[A-Z]{3}$/.test(currency) ? currency : 'CRC',
    subtotal,
    tax,
    total,
    lines,
  }
}
