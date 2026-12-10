import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash, createHmac } from 'node:crypto'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
const { signAutomationPayload } = await import('../src/utils/automation.js')

const secret = 'secreto-de-prueba-del-flujo'
const data = { format: 'xml', issuer: 'Empresa de prueba', taxId: '3101000000', number: '00100001010000000001', date: '2026-12-02T08:00:00-06:00', total: '1250.50', currency: 'CRC' }

const workflow = JSON.parse(readFileSync(new URL('../../n8n/workflows/bva-facturas-por-correo.json', import.meta.url), 'utf8'))
type WorkflowNode = { name: string; parameters: { jsCode?: string } }
const nodes = workflow.nodes as WorkflowNode[]
const script = (name: string) => nodes.find(node => node.name === name)!.parameters.jsCode!
test('JSON del flujo válido, conexiones existentes y firma compatible con la API', () => {
  assert.equal(new Set(nodes.map(node => node.name)).size, nodes.length)
  for (const [source, connection] of Object.entries(workflow.connections)) {
    assert.ok(nodes.some(node => node.name === source))
    for (const output of (connection as { main: Array<Array<{ node: string }>> }).main) {
      for (const target of output) assert.ok(nodes.some(node => node.name === target.node))
    }
  }
  for (const node of nodes) if (node.parameters.jsCode) new (Object.getPrototypeOf(async function () {}).constructor)(node.parameters.jsCode)
  const run = new Function('$input', '$env', 'require', script('Firmar evento'))
  const [result] = run({ all: () => [{ json: data }] }, { BVA_WEBHOOK_SECRET: secret }, () => ({ createHash, createHmac }))
  assert.equal(result.json.signature, signAutomationPayload(secret, result.json.timestamp, result.json.body))
  assert.deepEqual(JSON.parse(result.json.body).data, data)
  assert.equal(workflow.settings.errorWorkflow, 'CAMBIAR_ID_DEL_FLUJO_DE_ERRORES')
})

test('id estable: reprocesar el mismo correo no duplica la factura y la API recibe reintentos', () => {
  const run = new Function('$input', '$env', 'require', script('Firmar evento'))
  const sign = (json: unknown) => JSON.parse(run({ all: () => [{ json }] }, { BVA_WEBHOOK_SECRET: secret }, () => ({ createHash, createHmac }))[0].json.body).id as string
  const first = sign(data)
  assert.equal(sign({ ...data }), first)
  assert.match(first, /^xml-[0-9a-f]{56}$/)
  assert.ok(first.length <= 64) // el validador de la API acepta hasta 64
  assert.notEqual(sign({ ...data, number: '00100001010000000002' }), first)
  const pdf = { format: 'pdf', issuer: null, taxId: null, number: null, date: null, total: null, currency: null, text: 'Factura 1' }
  assert.equal(sign(pdf), sign({ ...pdf }))
  assert.notEqual(sign(pdf), sign({ ...pdf, text: 'Factura 2' }))
  const send = workflow.nodes.find((node: { name: string }) => node.name === 'Enviar a BVA')
  assert.equal(send.retryOnFail, true)
  // Todos los intentos caben en los 300 s de vigencia de la firma (middlewares/signedWebhook.ts).
  assert.ok(send.maxTries * send.waitBetweenTries <= 300_000)
})
test('extrae campos de Hacienda con prefijos y conserva texto PDF', () => {
  const runXml = new Function('$input', script('Datos de Hacienda'))
  const [result] = runXml({ all: () => [{ json: { 'fe:FacturaElectronica': {
    'fe:Emisor': { 'fe:Nombre': data.issuer, 'fe:Identificacion': { 'fe:Numero': data.taxId } },
    'fe:NumeroConsecutivo': data.number, 'fe:FechaEmision': data.date,
    'fe:ResumenFactura': { 'fe:TotalComprobante': data.total, 'fe:CodigoTipoMoneda': { 'fe:CodigoMoneda': 'CRC' } },
  } } }] })
  assert.deepEqual(result.json, data)
  assert.throws(() => runXml({ all: () => [{ json: {} }] }), /incompleto/)
  const runPdf = new Function('$input', script('Datos del PDF'))
  assert.equal(runPdf({ all: () => [{ json: { text: 'Factura PDF' } }] })[0].json.text, 'Factura PDF')
  assert.throws(() => runPdf({ all: () => [{ json: { text: '' } }] }), /sin texto/)
})


test('separa varios adjuntos sin incluir imágenes y conserva su correspondencia', () => {
  const run = new Function('$input', script('Separar adjuntos'))
  const xml = { fileName: 'factura.XML' }
  const pdf = { fileName: 'factura.pdf' }
  const result = run({ all: () => [{ json: {}, binary: { a: xml, b: pdf, c: { fileName: 'firma.png' } } }] })
  assert.deepEqual(result.map((item: { json: unknown }) => item.json), [{ format: 'xml' }, { format: 'pdf' }])
  assert.equal(result[0].binary.data, xml)
  assert.equal(result[1].binary.data, pdf)
  assert.deepEqual(result[1].pairedItem, { item: 0 })
  assert.deepEqual(run({ all: () => [{ json: {} }] }), [])
})

test('lector XML rechaza entidades y documentos demasiado grandes', async () => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  const read = new AsyncFunction('$input', script('Leer XML'))
  const run = (buffer: Buffer) => read.call({ helpers: { getBinaryDataBuffer: async () => buffer } }, { all: () => [{}] })
  assert.equal((await run(Buffer.from('<FacturaElectronica/>')))[0].json.xml, '<FacturaElectronica/>')
  await assert.rejects(run(Buffer.from('<!DOCTYPE xml>')), /entidades/)
  await assert.rejects(run(Buffer.alloc(1000001)), /límite/)
})
