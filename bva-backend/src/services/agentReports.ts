import { createHash } from 'node:crypto'
import type { Transaction } from 'sequelize'
import { StoredFile, Tenant } from '../models/index.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { newStoredName, removeContent, safeName, saveContent, TENANT_MAX_BYTES, TENANT_MAX_FILES } from './fileStorage.js'
import { buildPdf, type PdfBlock } from './simplePdf.js'

type Json = Record<string, unknown>
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const str = (value: unknown) => (value === null || value === undefined ? '' : String(value))
const money = (value: unknown) => Number(value ?? 0).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Título del archivo de cada agente (sin extensión). */
const TITLES: Record<string, string> = {
  contable: 'Cierre contable',
  analista: 'Análisis del negocio',
  rrhh: 'Consulta de recursos humanos',
  cumplimiento: 'Consulta de protección de datos',
  inventario: 'Pedido de reposición',
}

/** Bloques del PDF a partir de la salida de un agente. `undefined` si ese agente no guarda reportes. */
export function reportBlocks(code: string, output: Json, meta: { company: string; date: string; runId: string }): PdfBlock[] | undefined {
  const title = TITLES[code]
  if (!title) return undefined
  const head: PdfBlock[] = [
    { kind: 'title', text: `${title} · ${meta.company}` },
    { kind: 'small', text: `Generado por el agente de IA de BVA el ${meta.date} (ejecución n.º ${meta.runId}). Revíselo antes de usarlo.` },
  ]
  const bullets = (heading: string, items: unknown[]): PdfBlock[] =>
    items.length ? [{ kind: 'heading', text: heading }, ...items.map((item) => ({ kind: 'bullet' as const, text: str(item) }))] : []

  switch (code) {
    case 'contable':
      return [
        ...head,
        { kind: 'heading', text: 'Cifras del periodo' },
        { kind: 'text', text: `Ingresos: ${money(output.ingresos)} · Impuestos: ${money(output.impuestos)} · Pedidos: ${str(output.pedidos)}` },
        { kind: 'heading', text: 'Resumen' },
        { kind: 'text', text: str(output.resumen) },
        ...bullets('Alertas', list(output.alertas)),
        ...bullets('Recomendaciones', list(output.recomendaciones)),
      ]
    case 'analista':
      return [
        ...head,
        { kind: 'heading', text: 'Resumen' },
        { kind: 'text', text: str(output.resumen) },
        ...bullets('Métricas', list(output.metricas).map((m) => `${str((m as Json).nombre)}: ${str((m as Json).valor)}`)),
        ...bullets('Hallazgos', list(output.hallazgos)),
        ...bullets('Recomendaciones', list(output.recomendaciones)),
      ]
    case 'rrhh':
      return [
        ...head,
        { kind: 'heading', text: 'Respuesta' },
        { kind: 'text', text: str(output.respuesta) },
        ...bullets('Base legal', list(output.articulos)),
        ...bullets('Acciones sugeridas', list(output.accionesSugeridas)),
        ...(output.requiereAbogado ? [{ kind: 'heading' as const, text: 'Este caso requiere la revisión de un abogado.' }] : []),
      ]
    case 'cumplimiento':
      return [
        ...head,
        { kind: 'heading', text: 'Respuesta' },
        { kind: 'text', text: str(output.respuesta) },
        ...bullets('Riesgos', list(output.riesgos).map((r) => `[${str((r as Json).nivel)}] ${str((r as Json).descripcion)}`)),
        ...bullets('Referencias', list(output.referencias)),
        ...(output.requiereRevisionLegal ? [{ kind: 'heading' as const, text: 'Requiere revisión legal antes de aplicarse.' }] : []),
      ]
    case 'inventario':
      return [
        ...head,
        ...bullets(
          'Productos a reponer',
          list(output.reponer).map((p) => {
            const row = p as Json
            return `${str(row.sku)} · ${str(row.producto)}: pedir ${str(row.cantidadSugerida)} (quedan ${str(row.existencias)}, para ${str(row.diasRestantes)} días)`
          }),
        ),
        ...(list(output.reponer).length ? [] : [{ kind: 'text' as const, text: 'No hay productos que reponer por ahora.' }]),
        ...bullets('Sin movimiento en el periodo', list(output.sinMovimiento).map((p) => `${str((p as Json).sku)} · ${str((p as Json).producto)} (${str((p as Json).existencias)} en existencia)`)),
        { kind: 'heading', text: 'Resumen' },
        { kind: 'text', text: str(output.resumen) },
      ]
  }
  return undefined
}

export const reportName = (code: string, date: string) => `${TITLES[code] ?? 'Reporte'} ${date}`

/**
 * Guarda un PDF generado en los Archivos de la empresa, con el mismo cupo que una subida. Anota en
 * `written` el archivo escrito en disco: si la transacción termina fallando, quien llama lo borra
 * con `discardWritten`.
 */
export async function storeGeneratedPdf(
  tenantId: Id, userId: Id, name: string, blocks: PdfBlock[], transaction: Transaction, written: string[],
): Promise<StoredFile> {
  const data = buildPdf(blocks)
  const kind = { mime: 'application/pdf', extensions: ['pdf'] }
  await Tenant.findByPk(tenantId, { transaction, lock: transaction.LOCK.UPDATE })
  const where = { tenantId }
  const used = Number((await StoredFile.sum('sizeBytes', { where, transaction })) ?? 0)
  if (used + data.length > TENANT_MAX_BYTES || (await StoredFile.count({ where, transaction })) >= TENANT_MAX_FILES) {
    throw new HttpError(409, 'Su empresa llegó al cupo de archivos; elimine algunos')
  }
  const storedName = newStoredName(kind)
  await saveContent(tenantId, storedName, data)
  written.push(storedName)
  return StoredFile.create(
    { tenantId, uploadedBy: userId, originalName: safeName(name, kind), storedName, mimeType: kind.mime, sizeBytes: data.length, sha256: createHash('sha256').update(data).digest('hex') },
    { transaction },
  )
}

/** Borra del disco los archivos de una transacción que no llegó a confirmarse. */
export async function discardWritten(tenantId: Id, written: readonly string[]): Promise<void> {
  for (const storedName of written) await removeContent(tenantId, storedName).catch(() => undefined)
}
