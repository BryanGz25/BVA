import type { AgentInput } from 'bva-agents'
import { DEMO_TIMEZONE, localDay, type DemoCompanyId } from './demoData.js'

/**
 * Casos de la demostración pública. Cada uno fija el agente, la empresa ficticia y la entrada:
 * el visitante solo elige el caso, nunca escribe lo que se le manda a la IA (así nadie usa la demo
 * como un chat gratis ni le inyecta instrucciones).
 */
export type DemoScenario = {
  id: string
  agent: string
  company: DemoCompanyId
  companyName: string
  input(now: Date): AgentInput
}

/** Clave de acceso de Hacienda: país, fecha, cédula, consecutivo, situación y código de seguridad (50 dígitos). */
const claveHacienda = (ddmmyy: string, cedula: string, consecutivo: string, seguridad: string) => `506${ddmmyy}${cedula}${consecutivo}1${seguridad}`

const SOL_CLAVE = claveHacienda('101226', '003101123456', '00100001010000000123', '47382915')
const SERVICE_CLAVE = claveHacienda('091226', '003102654321', '00100001010000000456', '90217364')

/** Primer y último día del mes anterior (en hora de Costa Rica). */
function previousMonth(now: Date): { desde: string; hasta: string } {
  const [year, month] = localDay(now).split('-').map(Number) as [number, number]
  const first = new Date(Date.UTC(year, month - 2, 1))
  const last = new Date(Date.UTC(year, month - 1, 0))
  return { desde: first.toISOString().slice(0, 10), hasta: last.toISOString().slice(0, 10) }
}

const CLINIC = { company: 'clinica', companyName: 'Clínica Dental Sonrisa' } as const
const DISTRIBUTOR = { company: 'distribuidora', companyName: 'Distribuidora La Meseta' } as const

export const DEMO_SCENARIOS: readonly DemoScenario[] = Object.freeze([
  {
    id: 'atencion-precio',
    agent: 'atencion',
    ...CLINIC,
    input: () => ({
      mensaje: 'Hola, buenas tardes. ¿Cuánto cuesta una limpieza dental y tienen campo esta semana? Soy Laura Mora, mi número es 8888-1234.',
      canal: 'whatsapp',
      contacto: { nombre: 'Laura Mora', telefono: '+50688881234' },
    }),
  },
  {
    id: 'atencion-queja',
    agent: 'atencion',
    ...CLINIC,
    input: () => ({
      mensaje: 'Es la segunda vez que me cobran el mismo tratamiento y nadie me contesta. Quiero que me devuelvan la plata.',
      canal: 'correo',
    }),
  },
  {
    id: 'facturas-correcta',
    agent: 'facturas',
    ...DISTRIBUTOR,
    input: () => ({
      remitente: 'facturacion@distribuidorasol.cr',
      correo: [
        'Factura electrónica de Distribuidora Sol S.A., cédula jurídica 3-101-123456.',
        `Clave: ${SOL_CLAVE}`,
        'Consecutivo: 00100001010000000123. Fecha de emisión: 2026-12-10. Moneda: CRC.',
        'Detalle: 20 cajas de café molido 500 g a 4500 cada una = 90000; 10 bolsas de azúcar de 2 kg a 1800 cada una = 18000.',
        'Subtotal 108000. IVA 13 % 14040. Total 122040.',
      ].join('\n'),
    }),
  },
  {
    id: 'facturas-error',
    agent: 'facturas',
    ...DISTRIBUTOR,
    input: () => ({
      remitente: 'cobros@serviciosdelvalle.cr',
      correo: [
        'Factura electrónica de Servicios Técnicos del Valle S.A., cédula jurídica 3-102-654321.',
        `Clave: ${SERVICE_CLAVE}`,
        'Consecutivo: 00100001010000000456. Fecha de emisión: 2026-12-09. Moneda: CRC.',
        'Detalle: 2 visitas de mantenimiento de la flota a 45000 cada una = 90000.',
        'Subtotal 90000. IVA 13 % 11700. Total 103700.',
      ].join('\n'),
    }),
  },
  {
    id: 'contable-cierre',
    agent: 'contable',
    ...DISTRIBUTOR,
    input: (now) => ({ ...previousMonth(now), pregunta: '¿Cómo cerramos el mes y qué debo revisar antes de declarar el IVA?' }),
  },
  {
    id: 'rrhh-aguinaldo',
    agent: 'rrhh',
    ...DISTRIBUTOR,
    input: () => ({ consulta: 'Una colaboradora entró a trabajar el 1 de marzo con un salario de 650 000 colones al mes. ¿Cómo calculo su aguinaldo de este año?' }),
  },
  {
    id: 'analista-mes',
    agent: 'analista',
    ...CLINIC,
    input: (now) => ({
      pregunta: '¿Cómo nos fue este mes comparado con el anterior y dónde debería poner la atención?',
      desde: previousMonth(now).desde,
      hasta: localDay(now),
    }),
  },
  {
    id: 'cumplimiento-pacientes',
    agent: 'cumplimiento',
    ...CLINIC,
    input: () => ({ consulta: 'Vamos a guardar datos de pacientes que nos escriben por WhatsApp. ¿Qué debemos revisar para cumplir con la ley de protección de datos?' }),
  },
  {
    id: 'ventas-seguimiento',
    agent: 'ventas',
    ...CLINIC,
    input: () => ({ diasSinMovimiento: 7, limite: 6 }),
  },
  {
    id: 'reservas-ocupacion',
    agent: 'reservas',
    company: 'cabinas',
    companyName: 'Cabinas Río Verde',
    input: (now) => ({ desde: localDay(now), hasta: localDay(now, 30), lugar: 'La Fortuna' }),
  },
  {
    id: 'logistica-rutas',
    agent: 'logistica',
    ...DISTRIBUTOR,
    input: (now) => ({ fecha: localDay(now, 1), lugar: 'San José' }),
  },
  {
    id: 'seguimiento-clientes',
    agent: 'seguimiento',
    company: 'bva',
    companyName: 'BVA Business Solutions',
    input: () => ({ dias: 30 }),
  },
] satisfies DemoScenario[])

export const DEMO_SCENARIO_IDS = DEMO_SCENARIOS.map((scenario) => scenario.id)
export const findScenario = (id: string) => DEMO_SCENARIOS.find((scenario) => scenario.id === id)

export const DEMO_CLOCK = (now: Date) => ({ now, timezone: DEMO_TIMEZONE })
