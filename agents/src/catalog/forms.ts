/**
 * Formulario de cada agente para el panel: qué pide, en palabras de una pyme. El panel arma el
 * formulario con esto y envía la entrada que espera `parseInput`, así nadie escribe JSON.
 *
 * `name` es la clave en la entrada; con punto ("contacto.nombre") va dentro de un objeto.
 * Un agente nuevo debe tener su formulario aquí: una prueba lo exige.
 */
export type FormFieldKind = 'text' | 'textarea' | 'date' | 'number' | 'select' | 'multiselect'

export type FormField = {
  name: string
  label: string
  kind: FormFieldKind
  required?: boolean
  help?: string
  placeholder?: string
  options?: ReadonlyArray<{ value: string; label: string }>
  min?: number
  max?: number
  /** Valor inicial. En fechas: 'today', 'tomorrow' o 'monthStart' (primer día del mes en curso). */
  default?: string | number | readonly string[]
}

const opt = (value: string, label: string) => ({ value, label })

const desde: FormField = { name: 'desde', label: 'Desde', kind: 'date', required: true, default: 'monthStart' }
const hasta: FormField = { name: 'hasta', label: 'Hasta (inclusive)', kind: 'date', required: true, default: 'today' }

export const AGENT_FORMS: Readonly<Record<string, readonly FormField[]>> = Object.freeze({
  facturas: [
    {
      name: 'correo', label: 'Texto del correo o XML de la factura', kind: 'textarea', required: true,
      help: 'Copie el cuerpo del correo o pegue el XML de la factura electrónica. No se leen imágenes ni PDF escaneados.',
    },
    { name: 'remitente', label: 'Correo del proveedor', kind: 'text', placeholder: 'facturacion@proveedor.cr' },
  ],
  rag: [{ name: 'pregunta', label: 'Su pregunta', kind: 'textarea', required: true, placeholder: '¿Cuánto cuesta una limpieza dental y cuánto dura?' }],
  multimedia: [
    { name: 'objetivo', label: '¿Qué quiere comunicar?', kind: 'textarea', required: true, placeholder: 'Promocionar el 2x1 de diciembre' },
    {
      name: 'formato', label: 'Formato', kind: 'select', default: 'publicacion',
      options: [opt('publicacion', 'Publicación'), opt('video_corto', 'Video corto (guion)'), opt('correo', 'Correo'), opt('banner', 'Banner')],
    },
    { name: 'publico', label: 'Público', kind: 'text', placeholder: 'Familias jóvenes' },
  ],
  contable: [desde, hasta, { name: 'pregunta', label: 'Pregunta (opcional)', kind: 'textarea', placeholder: '¿Cómo cerramos el mes?' }],
  rrhh: [
    {
      name: 'consulta', label: 'Consulta de recursos humanos', kind: 'textarea', required: true,
      help: 'Toda respuesta queda para revisión de una persona antes de aplicarla.',
    },
  ],
  atencion: [
    { name: 'mensaje', label: 'Mensaje del cliente', kind: 'textarea', required: true },
    {
      name: 'canal', label: 'Canal', kind: 'select', default: 'web',
      options: [opt('web', 'Sitio web'), opt('whatsapp', 'WhatsApp'), opt('correo', 'Correo'), opt('facebook', 'Facebook'), opt('instagram', 'Instagram')],
    },
    { name: 'contacto.nombre', label: 'Nombre que dio el cliente', kind: 'text' },
    { name: 'contacto.telefono', label: 'Teléfono que dio el cliente', kind: 'text', placeholder: '+506 8888 1234' },
    { name: 'contacto.correo', label: 'Correo que dio el cliente', kind: 'text' },
  ],
  analista: [{ name: 'pregunta', label: 'Pregunta de negocio', kind: 'textarea', required: true, placeholder: '¿Cómo nos fue este mes?' }, desde, hasta],
  cumplimiento: [{ name: 'consulta', label: 'Consulta sobre protección de datos', kind: 'textarea', required: true }],
  redes: [
    { name: 'tema', label: 'Tema de las publicaciones', kind: 'textarea', required: true },
    {
      name: 'redes', label: 'Redes', kind: 'multiselect', default: ['facebook', 'instagram'],
      options: [opt('facebook', 'Facebook'), opt('instagram', 'Instagram'), opt('linkedin', 'LinkedIn'), opt('tiktok', 'TikTok'), opt('x', 'X')],
    },
    { name: 'tono', label: 'Tono', kind: 'select', default: 'cercano', options: [opt('cercano', 'Cercano'), opt('profesional', 'Profesional'), opt('divertido', 'Divertido')] },
    { name: 'cantidad', label: 'Publicaciones por red', kind: 'number', min: 1, max: 7, default: 3 },
  ],
  citas: [
    { name: 'fecha', label: 'Día de las citas', kind: 'date', default: 'tomorrow', help: 'Por defecto, mañana.' },
    { name: 'canal', label: 'Canal', kind: 'select', default: 'whatsapp', options: [opt('whatsapp', 'WhatsApp'), opt('correo', 'Correo')] },
  ],
  ventas: [
    { name: 'diasSinMovimiento', label: 'Días sin movimiento', kind: 'number', min: 1, max: 180, default: 7 },
    { name: 'limite', label: 'Máximo de prospectos', kind: 'number', min: 1, max: 30, default: 10 },
  ],
  inventario: [
    { name: 'dias', label: 'Días de ventas a revisar', kind: 'number', min: 7, max: 180, default: 30 },
    { name: 'diasCobertura', label: 'Días que debe alcanzar el inventario', kind: 'number', min: 3, max: 90, default: 15 },
  ],
  reservas: [desde, hasta, { name: 'lugar', label: 'Lugar (para el clima)', kind: 'text', placeholder: 'La Fortuna' }],
  logistica: [
    { name: 'fecha', label: 'Día de los despachos', kind: 'date', default: 'tomorrow', help: 'Por defecto, mañana.' },
    { name: 'lugar', label: 'Lugar (para el clima)', kind: 'text', placeholder: 'San José' },
  ],
  cobros: [
    { name: 'diasPorVencer', label: 'Incluir las que vencen en los próximos días', kind: 'number', min: 0, max: 30, default: 5 },
    { name: 'limite', label: 'Máximo de cuentas', kind: 'number', min: 1, max: 50, default: 20 },
  ],
  seguimiento: [{ name: 'dias', label: 'Días a revisar', kind: 'number', min: 7, max: 90, default: 30 }],
})

/** Formulario de un agente por su código (lista vacía si no tiene). */
export const formOf = (code: string): readonly FormField[] => AGENT_FORMS[code] ?? []
