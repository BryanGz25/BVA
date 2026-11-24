/**
 * Reporte de costos y precios por agente en Markdown.
 *   npm run costs                 # usa el tipo de cambio de hoy (BCCR vía API de Hacienda)
 *   npm run costs -- 450          # o uno fijo
 */
import { AGENTS, estimateCosts, PROVIDER_PRICES } from '../src/index.js'

async function exchangeRate(): Promise<{ rate: number; source: string }> {
  const fixed = Number(process.argv[2])
  if (fixed > 0) return { rate: fixed, source: 'indicado a mano' }
  try {
    const response = await fetch('https://api.hacienda.go.cr/indicadores/tc/dolar', { signal: AbortSignal.timeout(8_000) })
    const data = (await response.json()) as { venta: { fecha: string; valor: number } }
    return { rate: data.venta.valor, source: `BCCR, venta del ${data.venta.fecha}` }
  } catch {
    return { rate: 450, source: 'valor de respaldo (sin conexión)' }
  }
}

const crc = (n: number, d = 2) => `₡${n.toLocaleString('es-CR', { minimumFractionDigits: d, maximumFractionDigits: d })}`
const int = (n: number) => n.toLocaleString('es-CR', { maximumFractionDigits: 0 })
const pct = (n: number) => `${(n * 100).toLocaleString('es-CR', { maximumFractionDigits: 1 })} %`

const { rate, source } = await exchangeRate()
const rows = estimateCosts(rate)
const price = PROVIDER_PRICES['deepseek-flash'].peak
console.log(`Tipo de cambio: ₡${rate} por USD (${source}). Modelo deepseek-flash, tarifa de hora pico: entrada $${price.miss}/M, caché $${price.hit}/M, salida $${price.output}/M.\n`)
console.log('| Agente | Tokens por ejecución (típico / máximo) | Costo IA por ejecución (típico / máximo) | Uso típico al mes | Costo IA al mes | Licencia propuesta | Ejecuciones incluidas | Costo IA con la cuota llena | % del precio |')
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for (const r of rows) {
  const agent = AGENTS.find((a) => a.code === r.code)!
  const license = r.license.monthlyCRC ? crc(r.license.monthlyCRC, 0) : 'Interno'
  console.log(
    `| ${agent.name} (\`${r.code}\`) | ${int(r.typical.total)} / ${int(r.max.total)} | ${crc(r.typical.crc)} / ${crc(r.max.crc)} | ${int(r.monthly.runs)} | ${crc(r.monthly.crc)} | ${license} | ${r.license.includedRuns ? int(r.license.includedRuns) : '—'} | ${r.license.includedRuns ? crc(r.license.aiCostAtQuotaCRC, 0) : '—'} | ${r.license.monthlyCRC ? pct(r.license.aiShare) : '—'} |`,
  )
}
