import type { DemoScenarioId } from '../config/agentDemo'
import type { DemoRunView } from '../utils/agentLiveDemo'

/**
 * Resultados de ejemplo de la demostración de agentes: lo que un agente entrega en cada caso. Sirven
 * cuando la IA en vivo no está disponible o falla (la página lo avisa siempre). Tienen la misma forma
 * que la salida real de cada agente (agents/src/catalog/*.ts). Son datos ficticios.
 */
export type DemoSample = Pick<DemoRunView, 'result' | 'output' | 'reviewReason' | 'tools'>

const FINAL = 'entregar_resultado'
const iso = (hourUtc: number, minute = 0) => `2026-12-15T${String(hourUtc).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`

export const DEMO_SAMPLES: Record<DemoScenarioId, DemoSample> = {
  'atencion-precio': {
    result: 'ok',
    reviewReason: null,
    tools: ['buscar_catalogo', 'registrar_prospecto', FINAL],
    output: {
      respuesta:
        '¡Hola, Laura! Gracias por escribirle a Clínica Dental Sonrisa. La limpieza dental cuesta ₡25 000 y dura unos 45 minutos. Una persona de recepción le confirma hoy mismo los espacios disponibles de esta semana para que elija el que mejor le quede. ¿Le sirve más en la mañana o en la tarde?',
      intencion: 'cita',
      escalar: false,
      motivoEscalamiento: null,
      prospectoId: '9001',
    },
  },
  'atencion-queja': {
    result: 'revisar',
    reviewReason: 'Escalado: Reclamo por doble cobro del mismo tratamiento',
    tools: [FINAL],
    output: {
      respuesta:
        'Lamentamos mucho lo que le pasó y la molestia de no recibir respuesta. Ya pasamos su caso a la administración para que revisen el cobro y la contacten hoy mismo. Si nos confirma la fecha del tratamiento y los últimos cuatro dígitos de la tarjeta, la revisión será más rápida.',
      intencion: 'queja',
      escalar: true,
      motivoEscalamiento: 'Reclamo por doble cobro del mismo tratamiento',
      prospectoId: null,
    },
  },
  'facturas-correcta': {
    result: 'ok',
    reviewReason: null,
    tools: [FINAL],
    output: {
      esFactura: true,
      proveedor: { nombre: 'Distribuidora Sol S.A.', identificacion: '3-101-123456' },
      numero: '00100001010000000123',
      clave: '50610122600310112345600100001010000000123147382915',
      fecha: '2026-12-10',
      moneda: 'CRC',
      lineas: [
        { descripcion: 'Café molido 500 g (caja)', cantidad: 20, precioUnitario: 4500, total: 90000 },
        { descripcion: 'Azúcar 2 kg (bolsa)', cantidad: 10, precioUnitario: 1800, total: 18000 },
      ],
      subtotal: 108000,
      impuesto: 14040,
      total: 122040,
      observaciones: 'Factura completa: la clave tiene 50 dígitos, el consecutivo 20 y las líneas suman el subtotal.',
    },
  },
  'facturas-error': {
    result: 'revisar',
    reviewReason: 'Subtotal más impuesto no coincide con el total',
    tools: [FINAL],
    output: {
      esFactura: true,
      proveedor: { nombre: 'Servicios Técnicos del Valle S.A.', identificacion: '3-102-654321' },
      numero: '00100001010000000456',
      clave: '50609122600310265432100100001010000000456190217364',
      fecha: '2026-12-09',
      moneda: 'CRC',
      lineas: [{ descripcion: 'Visita de mantenimiento de la flota', cantidad: 2, precioUnitario: 45000, total: 90000 }],
      subtotal: 90000,
      impuesto: 11700,
      total: 103700,
      observaciones: 'Los montos se copiaron tal como vienen en la factura. Conviene pedirle al proveedor una nota de crédito o la factura corregida antes de pagar.',
    },
  },
  'contable-cierre': {
    result: 'revisar',
    reviewReason: 'Hay alertas contables para revisar',
    tools: ['resumen_ventas', FINAL],
    output: {
      resumen: 'El mes cerró con 210 pedidos y ₡3 150 000 en ventas cobradas. De ese monto, ₡362 389 corresponden al IVA del 13 %.',
      ingresos: 3150000,
      impuestos: 362389.38,
      pedidos: 210,
      alertas: [
        '13 pedidos siguen pendientes de pago: confirme si se cobran o se anulan antes de declarar.',
        'El IVA cobrado debe coincidir con el de las facturas emitidas. Revise cualquier diferencia con su contador.',
      ],
      recomendaciones: [
        'Concilie los cobros por SINPE y tarjeta contra el banco antes de cerrar.',
        'Pida factura electrónica en todas las compras con IVA acreditable.',
      ],
    },
  },
  'rrhh-aguinaldo': {
    result: 'revisar',
    reviewReason: 'Orientación laboral: una persona debe revisarla y confirmar los artículos citados antes de aplicarla',
    tools: [FINAL],
    output: {
      respuesta:
        'El aguinaldo es un doceavo de todos los salarios, ordinarios y extraordinarios, devengados entre el 1 de diciembre del año anterior y el 30 de noviembre. Como la colaboradora entró el 1 de marzo, cuenta nueve meses (marzo a noviembre): 650 000 × 9 ÷ 12 = ₡487 500, siempre que haya recibido ese salario completo cada mes. Si tuvo horas extra o comisiones, también se suman. Debe pagarse a más tardar el 20 de diciembre.',
      articulos: ['Ley 2412, Ley de Aguinaldo para empleados de empresa privada'],
      accionesSugeridas: [
        'Sume los salarios realmente pagados de marzo a noviembre, con horas extra y comisiones.',
        'Programe el pago antes del 20 de diciembre.',
        'Confirme el cálculo con su contador o asesor laboral antes de pagar.',
      ],
      requiereAbogado: false,
    },
  },
  'analista-mes': {
    result: 'ok',
    reviewReason: null,
    tools: ['resumen_ventas', 'resumen_citas', 'embudo_prospectos', 'resumen_ventas', FINAL],
    output: {
      resumen: 'Se vende más seguido, pero en compras más pequeñas: los pedidos por día suben y el ticket promedio baja. Las ausencias a citas siguen siendo la fuga más fácil de corregir.',
      metricas: [
        { nombre: 'Ventas cobradas (mes anterior)', valor: '3150000.00' },
        { nombre: 'Pedidos (mes anterior)', valor: '210' },
        { nombre: 'Ticket promedio (mes anterior)', valor: '15989.85' },
        { nombre: 'Ventas cobradas (mes actual)', valor: '1561000.00' },
        { nombre: 'Pedidos (mes actual)', valor: '112' },
        { nombre: 'Ticket promedio (mes actual)', valor: '14866.67' },
        { nombre: 'Tasa de cierre de prospectos', valor: '30,0 %' },
        { nombre: 'Ausencias a citas', valor: '12 (8,0 %)' },
      ],
      hallazgos: [
        'El ritmo de pedidos subió de 7 a 8 por día, pero el ticket promedio bajó de ₡15 990 a ₡14 867.',
        'La tasa de cierre de prospectos es sana (9 de 30), pero 12 de 150 citas terminaron en ausencia.',
      ],
      recomendaciones: [
        'Ofrezca un paquete de limpieza más valoración para subir el ticket promedio.',
        'Active recordatorios por WhatsApp el día anterior a cada cita.',
        'Dé seguimiento esta semana a los prospectos que llevan más de 7 días sin respuesta.',
      ],
    },
  },
  'cumplimiento-pacientes': {
    result: 'revisar',
    reviewReason: 'Requiere revisión legal',
    tools: ['resumen_bitacora', FINAL],
    output: {
      respuesta:
        'Los datos de salud son datos sensibles según la Ley 8968, así que guardarlos exige más cuidado. Antes de empezar: pida consentimiento informado y por escrito, explique para qué usará los datos, limite quién puede verlos y diga si un proveedor fuera del país (WhatsApp o la IA) procesa los mensajes. No los use para algo distinto a lo que el paciente aceptó.',
      riesgos: [
        { descripcion: 'Guardar fotos o datos clínicos del chat sin consentimiento expreso por escrito', nivel: 'alto' },
        { descripcion: 'Atender pacientes desde el teléfono personal de una persona del equipo', nivel: 'medio' },
        { descripcion: 'No informar que un proveedor fuera del país procesa los mensajes', nivel: 'medio' },
        { descripcion: 'Conservar conversaciones sin un plazo de eliminación', nivel: 'bajo' },
      ],
      referencias: ['Ley 8968, Protección de la Persona frente al Tratamiento de sus Datos Personales', 'Lineamientos de la PRODHAB'],
      requiereRevisionLegal: true,
    },
  },
  'ventas-seguimiento': {
    result: 'ok',
    reviewReason: null,
    tools: ['prospectos_estancados', 'buscar_catalogo', FINAL],
    output: {
      resumen: 'Seis prospectos llevan entre 8 y 30 días sin movimiento. Dos de ellos suman más de ₡1,1 millones en tratamientos posibles: empiece por Marta Quesada y la Familia Ugalde.',
      seguimientos: [
        { prospectoId: '101', nombre: 'Marta Quesada', prioridad: 'alta', siguientePaso: 'Llamar hoy y ofrecer la valoración de ortodoncia para su hija.', mensaje: 'Hola, Marta. Le escribimos de Clínica Dental Sonrisa. Queda disponible la valoración de ortodoncia para su hija (₡20 000). ¿Le reservamos un espacio esta semana?' },
        { prospectoId: '104', nombre: 'Familia Ugalde', prioridad: 'alta', siguientePaso: 'Proponer una sola cita para las cuatro limpiezas y valoraciones.', mensaje: 'Hola, familia Ugalde. Podemos atender a los cuatro en una misma mañana para que no tengan que venir varias veces. ¿Qué día les queda mejor?' },
        { prospectoId: '103', nombre: 'Andrea Solano', prioridad: 'media', siguientePaso: 'Escribirle por correo con las fechas disponibles antes de su boda.', mensaje: 'Hola, Andrea. Para que su sonrisa quede lista antes de la boda, el blanqueamiento toma una sola sesión de una hora. ¿Vemos una fecha?' },
        { prospectoId: '105', nombre: 'Roberto Chaves', prioridad: 'baja', siguientePaso: 'Conseguir su teléfono respondiendo por correo.', mensaje: 'Hola, Roberto. ¿Le parece si le llamamos para contarle cómo funciona la resina? Si nos deja un número, lo hacemos con gusto.' },
        { prospectoId: '106', nombre: 'Daniela Pineda', prioridad: 'baja', siguientePaso: 'Confirmar que sí atendemos los sábados por la mañana.', mensaje: 'Hola, Daniela. Sí atendemos los sábados por la mañana. ¿Le reservamos su limpieza?' },
        { prospectoId: '102', nombre: 'José Brenes', prioridad: 'baja', siguientePaso: 'No tiene correo ni teléfono: pedirle un medio de contacto.', mensaje: 'Hola, José. Gracias por escribirnos. ¿Nos regala un número de teléfono para poder ayudarle mejor?' },
      ],
    },
  },
  'reservas-ocupacion': {
    result: 'ok',
    reviewReason: null,
    tools: ['ocupacion', 'clima', FINAL],
    output: {
      resumen: 'La ocupación del mes va bien en la Suite Jardín y en la Cabaña Volcán, pero la Casa Familiar y la Cabaña Río tienen muchas noches libres que se pueden llenar con promociones.',
      propiedades: [
        { nombre: 'Suite Jardín', ocupacion: 93.5, comentario: 'Casi llena: no necesita descuentos.' },
        { nombre: 'Cabaña Volcán', ocupacion: 77.4, comentario: 'Buen ritmo; mantenga la tarifa.' },
        { nombre: 'Cabaña Río', ocupacion: 54.8, comentario: 'Los huecos están entre semana.' },
        { nombre: 'Casa Familiar', ocupacion: 29, comentario: 'La más floja: 22 noches libres.' },
      ],
      huecos: ['Casa Familiar: 22 noches libres en el mes.', 'Cabaña Río: 14 noches libres, sobre todo de lunes a miércoles.'],
      promociones: [
        { titulo: 'Escapada familiar entre semana', detalle: '20 % de descuento en la Casa Familiar de domingo a jueves, con mínimo de 2 noches.', publico: 'Familias y grupos de amigos' },
        { titulo: 'Segunda noche a mitad de precio', detalle: 'En la Cabaña Río de lunes a miércoles. Pensada para quienes viajan sin prisa.', publico: 'Parejas y turismo nacional' },
        { titulo: 'Mañanas de aventura', detalle: 'El pronóstico trae sol en la mañana y lluvias por la tarde: ofrezca actividades al aire libre temprano y salida tardía.', publico: 'Visitantes que llegan por el volcán' },
      ],
    },
  },
  'logistica-rutas': {
    result: 'revisar',
    reviewReason: 'El plan tiene alertas',
    tools: ['despachos_del_dia', 'flota', 'clima', FINAL],
    output: {
      resumen: 'Siete despachos en tres rutas, sin ninguno pendiente. El camión en mantenimiento (BCD-444) no se usó.',
      rutas: [
        {
          camion: 'C-111111', conductor: 'Carlos Mora', despachos: ['501', '502', '503'], cargaKg: 1570, observaciones: 'Zona oeste. Primero Escazú, que cierra su ventana a las 10:00.',
          paradas: [
            { id: '501', referencia: 'DSP-2301', destino: 'Supermercado Fresh, Escazú', zona: 'Escazú', desde: iso(14), hasta: iso(16) },
            { id: '502', referencia: 'DSP-2302', destino: 'Pulpería Don Chepe, Santa Ana', zona: 'Santa Ana', desde: iso(15), hasta: iso(18) },
            { id: '503', referencia: 'DSP-2303', destino: 'Restaurante El Fogón, Escazú', zona: 'Escazú', desde: iso(15, 30), hasta: iso(17) },
          ],
        },
        {
          camion: 'CL-333333', conductor: 'María Fernanda Solís', despachos: ['504', '505'], cargaKg: 600, observaciones: 'Heredia. La Hilux no se pasa de su capacidad de 900 kg.',
          paradas: [
            { id: '504', referencia: 'DSP-2304', destino: 'Abastecedor La Esperanza, Heredia', zona: 'Heredia', desde: iso(16), hasta: iso(20) },
            { id: '505', referencia: 'DSP-2305', destino: 'Cafetería Aroma, Heredia', zona: 'Heredia', desde: iso(17), hasta: iso(21) },
          ],
        },
        {
          camion: 'M-222222', conductor: 'Luis Araya', despachos: ['506', '507'], cargaKg: 2150, observaciones: 'Alajuela. La carga pesada va en el camión más grande.',
          paradas: [
            { id: '506', referencia: 'DSP-2306', destino: 'Mayoreo Alajuela Centro', zona: 'Alajuela', desde: iso(19), hasta: iso(23) },
            { id: '507', referencia: 'DSP-2307', destino: 'Panadería Las Delicias, Alajuela', zona: 'Alajuela', desde: iso(20), hasta: iso(22) },
          ],
        },
      ],
      sinAsignar: [],
      alertas: [
        'Probabilidad de lluvia de 75 % en San José: prevea atrasos y proteja la carga.',
        'Sin peso registrado (la carga real puede ser mayor): DSP-2305.',
        'La licencia de María Fernanda Solís vence en 20 días.',
      ],
    },
  },
  'seguimiento-clientes': {
    result: 'ok',
    reviewReason: null,
    tools: ['estado_clientes', FINAL],
    output: {
      resumen: 'Dos clientes están en riesgo alto: uno con la suscripción vencida y otro que renueva en 5 días casi sin usar los agentes. Tres necesitan acompañamiento.',
      clientes: [
        { empresa: 'Taller Hermanos Rojas', riesgo: 'alto', motivo: 'Suscripción vencida hace 6 días y sin actividad desde hace 11.', accion: 'Llamar hoy para entender si hubo un problema de pago o de uso.' },
        { empresa: 'Distribuidora La Meseta', riesgo: 'alto', motivo: 'Renueva en 5 días y usó 38 ejecuciones con 7 licencias.', accion: 'Hacer una capacitación corta de los agentes de logística y facturas antes de la renovación.' },
        { empresa: 'Cabinas Río Verde', riesgo: 'medio', motivo: 'La prueba vence en 4 días y apenas usó 14 ejecuciones.', accion: 'Ofrecer una llamada para mostrarle el agente de reservas con sus datos.' },
        { empresa: 'Consultora Andina', riesgo: 'medio', motivo: 'Uso alto (305 ejecuciones) pero 28 con error.', accion: 'Revisar qué agente falla y corregirlo antes de que lo note.' },
        { empresa: 'Salón Bella Vida', riesgo: 'medio', motivo: 'Tiene 3 licencias y solo 2 ejecuciones; la última hace 19 días.', accion: 'Enviarle una guía rápida de atención al cliente por WhatsApp.' },
        { empresa: 'Clínica Dental Sonrisa', riesgo: 'bajo', motivo: 'Uso constante (212 ejecuciones) y renueva en 21 días.', accion: 'Ninguna por ahora.' },
      ],
    },
  },
}
