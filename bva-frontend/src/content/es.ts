/**
 * Textos visibles del sitio en español.
 * Centralizados aquí para poder traducirlos cuando BVA salga de Costa Rica.
 */

export const hero = {
  title: ['Su negocio,', 'en', 'automático.'],
  lead: 'Páginas web, automatización e inteligencia artificial para pymes y empresarios de Costa Rica. Sistemas que siguen trabajando cuando usted no está.',
  primaryCta: 'Contáctenos',
  secondaryCta: 'Ver servicios',
  sceneLabel: 'Logo de BVA en 3D: una B formada por una base y dos botones de play',
  videoLabel: 'Video de tecnología: interfaces y automatizaciones que avanzan con el scroll',
}

/** Un servicio de la sección "Qué hacemos". `details` solo aparece en la página /servicios. */
export type ServiceEntry = {
  id: string
  name: string
  text: string
  examples: string
  details?: readonly string[]
}

export const services: { eyebrow: string; title: string; lead: string; items: ServiceEntry[] } = {
  eyebrow: 'Servicios',
  title: 'Qué hacemos',
  lead: 'Empezamos por la tarea que más tiempo le quita. Después, todo lo demás.',
  items: [
    {
      id: 'web',
      name: 'Páginas web',
      text: 'Su negocio abierto las 24 horas: sitios rápidos que explican lo que vende y reciben clientes.',
      examples: 'Sitios de presentación, catálogos, reservas en línea',
      details: [
        'Diseño a la medida de su marca, pensado primero para celular.',
        'Formularios que llegan a su WhatsApp o correo al instante.',
        'Optimizado para que Google lo encuentre en Costa Rica.',
      ],
    },
    {
      id: 'automatizacion',
      name: 'Automatización',
      text: 'Las tareas que repite cada día, hechas solas: citas, recordatorios, cotizaciones y seguimiento.',
      examples: 'Flujos con WhatsApp, correo, hojas de cálculo y sus sistemas',
      details: [
        'Recordatorios de citas y cobros sin que nadie los escriba.',
        'Cotizaciones que se generan y envían en segundos.',
        'Conexión entre las herramientas que ya usa.',
      ],
    },
    {
      id: 'ia',
      name: 'Inteligencia artificial',
      text: 'Asistentes que responden a sus clientes con la información de su negocio, a cualquier hora.',
      examples: 'Chat en su web y WhatsApp, respuestas a preguntas frecuentes',
      details: [
        'Responde preguntas frecuentes con sus precios y horarios reales.',
        'Agenda citas y toma pedidos desde la conversación.',
        'Pasa la conversación a una persona cuando hace falta.',
      ],
    },
    {
      id: 'saas',
      name: 'SaaS y CRM',
      text: 'Un sistema propio para ver clientes, ventas y tareas en un solo lugar, hecho a la medida de cómo trabaja.',
      examples: 'Paneles de clientes, inventario, reportes',
      details: [
        'Historial de cada cliente y de cada venta.',
        'Inventario y órdenes de trabajo con avisos automáticos.',
        'Reportes semanales sin armar hojas de cálculo.',
      ],
    },
  ],
}

export const workProcess = {
  eyebrow: 'Proceso',
  title: 'Así lo ponemos en marcha',
  lead: 'Cuatro pasos, sin tecnicismos y con el costo claro desde el inicio.',
  sceneLabel:
    'Modelo 3D de una página web que se arma paso a paso: conversación, plano de diseño, construcción y lanzamiento',
  steps: [
    {
      name: 'Conversamos',
      text: 'Usted nos cuenta cómo funciona su negocio y qué tarea le quita más tiempo.',
    },
    {
      name: 'Diseñamos la solución',
      text: 'Le proponemos qué automatizar primero, cómo se verá y cuánto cuesta, antes de empezar.',
    },
    {
      name: 'Lo construimos',
      text: 'Desarrollamos su página, sus automatizaciones o su sistema, y lo probamos con usted.',
    },
    {
      name: 'Lo ponemos en marcha',
      text: 'Lo dejamos funcionando, le enseñamos a usarlo y seguimos cerca para ajustarlo.',
    },
  ],
}

export const platform = {
  eyebrow: 'Plataforma',
  title: 'Su negocio en una sola pantalla',
  lead: 'Además de proyectos a la medida, estamos construyendo nuestra propia plataforma: un CRM sencillo para pymes, con todo lo importante en un mismo lugar.',
  features: [
    { name: 'Clientes', text: 'Historial de cada cliente y sus conversaciones.' },
    { name: 'Ventas', text: 'Cotizaciones y oportunidades, de la consulta al pago.' },
    { name: 'Citas', text: 'Agenda con recordatorios automáticos por WhatsApp.' },
    { name: 'Reportes', text: 'Lo que pasó esta semana, sin armar hojas de cálculo.' },
  ],
  cta: 'Quiero conocerla',
  sceneLabel:
    'Demostración animada de la plataforma BVA: llega una consulta por WhatsApp, avanza hasta la venta y se actualizan los reportes',
  demo: {
    product: 'Plataforma BVA',
    search: 'Buscar clientes, ventas o citas',
    newButton: '+ Nuevo',
    menu: ['Inicio', 'Clientes', 'Ventas', 'Citas', 'Reportes'],
    stats: ['Clientes activos', 'Conversaciones', 'Ventas del mes'],
    columns: [
      { title: 'Nuevos', cards: ['Consulta por WhatsApp', 'Formulario de la web'] },
      { title: 'En conversación', cards: ['Cotización enviada'] },
      { title: 'Cerrados', cards: ['Servicio completado'] },
    ],
    liveCard: { name: 'Ana Rojas', detail: 'Reserva para 4 personas', done: 'Pagado' },
    chartTitle: 'Ventas de la semana',
    days: ['L', 'K', 'M', 'J', 'V', 'S', 'D'],
    toasts: [
      'Nueva consulta por WhatsApp de Ana Rojas',
      'Cotización enviada automáticamente',
      'Pago recibido: ₡45 000',
      'Recordatorio de cita enviado por WhatsApp',
    ],
  },
}

export const industries = {
  eyebrow: 'Para quién',
  title: 'Para negocios de todo tipo',
  lead: 'Si su negocio repite tareas, se puede automatizar. Algunos ejemplos:',
  items: [
    { name: 'Restaurantes y sodas', text: 'Reservas y pedidos por WhatsApp, menú en línea.' },
    {
      name: 'Salud y bienestar',
      text: 'Citas, recordatorios y confirmaciones para clínicas y spas.',
    },
    { name: 'Tiendas y comercio', text: 'Catálogo, inventario y avisos de pago.' },
    { name: 'Servicios profesionales', text: 'Cotizaciones, contratos y seguimiento de clientes.' },
    { name: 'Turismo y hospedaje', text: 'Disponibilidad, reservas y mensajes a huéspedes.' },
    { name: 'Talleres y técnicos', text: 'Órdenes de trabajo y avisos cuando todo está listo.' },
  ],
}

export const contact = {
  eyebrow: 'Contacto',
  title: '¿Qué tarea quiere dejar de hacer a mano?',
  lead: 'Cuéntenos en dos minutos. Le respondemos con una propuesta clara: qué haríamos, en cuánto tiempo y cuánto cuesta.',
  sceneLabel: 'Botones de play en 3D flotando de fondo',
  directTitle: 'O escríbanos directo',
  form: {
    name: 'Nombre',
    email: 'Correo',
    whatsapp: 'WhatsApp (opcional)',
    business: 'Tipo de negocio (opcional)',
    message: '¿Qué le gustaría automatizar?',
    consent:
      'Acepto que BVA use estos datos solo para responder mi solicitud, según la política de privacidad.',
    privacyLink: 'Ver política de privacidad',
    submit: 'Enviar solicitud',
    sending: 'Enviando…',
    sent: 'Recibimos su solicitud. Le escribimos al correo que dejó.',
    simulated:
      'Envío de prueba: configura VITE_CONTACT_WEBHOOK_URL para recibir solicitudes reales.',
    error: 'No se pudo enviar. Revise su conexión e inténtelo de nuevo.',
    purpose:
      'Usamos su nombre y correo para responderle. No los compartimos ni enviamos publicidad.',
  },
}

export const cta = {
  title: '¿Listo para dejar de hacerlo a mano?',
  lead: 'Cuéntenos qué tarea le quita más tiempo y le decimos cómo automatizarla.',
  button: 'Hablemos',
}

export const footer = {
  privacy: 'Política de privacidad',
  cookies: 'Este sitio no usa cookies de analítica ni de publicidad.',
  columns: { site: 'Sitio', contact: 'Contacto' },
}

export const pages = {
  home: {
    title: null,
    description:
      'Páginas web, automatización e inteligencia artificial para pymes y empresarios de Costa Rica.',
  },
  services: {
    title: 'Servicios',
    description:
      'Páginas web, automatización, asistentes con inteligencia artificial y CRM a la medida para pymes de Costa Rica.',
    heroTitle: 'Servicios que trabajan por usted',
    heroLead:
      'Elija entre una página blanca lista para personalizar o una solución modular a la medida de su negocio.',
  },
  platform: {
    title: 'Plataforma',
    description:
      'Plataforma BVA: un CRM sencillo para pymes con clientes, ventas, citas y reportes.',
  },
  contact: {
    title: 'Contacto',
    description: 'Cuéntenos qué quiere automatizar y le respondemos con una propuesta clara.',
  },
  privacy: {
    title: 'Política de privacidad',
    description: 'Cómo BVA Business Solutions trata los datos del formulario de contacto.',
  },
  notFound: {
    title: 'Página no encontrada',
    heading: 'Esta página no existe',
    text: 'La dirección que busca no existe o cambió de lugar. Vuelva al inicio o cuéntenos qué necesita.',
    home: 'Volver al inicio',
    contact: 'Ir a contacto',
  },
}

export const privacy = {
  draftNotice:
    'Borrador para revisión. Este texto debe revisarlo un abogado antes de publicar el sitio. Reemplace todos los datos entre corchetes.',
  updatedAt: 'Última actualización: [FECHA]',
  sections: [
    {
      title: 'Quién es responsable de sus datos',
      text: 'BVA Business Solutions, [RAZÓN SOCIAL], cédula [NÚMERO], con domicilio en [DIRECCIÓN], Costa Rica. Contacto: [CORREO].',
    },
    {
      title: 'Qué datos recogemos',
      text: 'Solo los que usted escribe en el formulario de contacto: nombre, correo y, si decide darlos, número de WhatsApp, tipo de negocio y el mensaje.',
    },
    {
      title: 'Para qué los usamos',
      text: 'Para responder su solicitud y enviarle una propuesta. No los usamos para publicidad ni los vendemos.',
    },
    {
      title: 'Con quién se comparten',
      text: 'Los datos se procesan con [PROVEEDOR DE AUTOMATIZACIÓN, p. ej. n8n] y se guardan en [SISTEMA Y PAÍS DONDE SE ALOJAN]. [Indicar si hay transferencia fuera de Costa Rica.]',
    },
    {
      title: 'Cuánto tiempo los guardamos',
      text: '[PLAZO], después del cual se eliminan.',
    },
    {
      title: 'Sus derechos',
      text: 'Puede pedir acceso, rectificación, cancelación u oposición al uso de sus datos, y retirar su consentimiento, escribiendo a [CORREO]. Conforme a la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales y su reglamento.',
    },
    {
      title: 'Cookies',
      text: 'Este sitio no usa cookies de analítica ni de publicidad. Si en el futuro se agregan, se pedirá su consentimiento antes de activarlas.',
    },
  ],
}

/** Un tipo de página que BVA ofrece: la página blanca (general) y la modular (a la medida). */
export type OfferingEntry = {
  id: string
  tag: string
  name: string
  summary: string
  audience: string
  points: readonly string[]
  cta: string
}

export const offerings: { eyebrow: string; title: string; lead: string; items: OfferingEntry[] } = {
  eyebrow: 'Tipos de página',
  title: 'Dos formas de tener su sitio',
  lead: 'Una base lista para comprar y personalizar, o una solución diseñada desde cero con la lógica de su negocio.',
  items: [
    {
      id: 'blanca',
      tag: 'Lista para usar',
      name: 'Página blanca',
      summary:
        'Una página general que usted compra y personaliza con su marca, sus textos, sus colores y sus productos. Sale al aire en pocos días.',
      audience: 'Ideal para negocios que quieren presencia en línea rápido y a un costo accesible.',
      points: [
        'Estructura probada: portada, servicios, contacto y WhatsApp.',
        'Personalice logo, colores, fotos y textos sin escribir código.',
        'Adaptada a celular y optimizada para Google.',
        'Precio fijo y tiempo de entrega corto.',
      ],
      cta: 'Quiero una página blanca',
    },
    {
      id: 'modular',
      tag: 'A la medida',
      name: 'Página modular',
      summary:
        'Una solución diseñada con las especificaciones propias de su negocio: usted elige los módulos y nosotros construimos la lógica que los conecta.',
      audience: 'Ideal para negocios con procesos propios: reservas, inventario, pagos, clientes o paneles.',
      points: [
        'Módulos a elección: reservas, inventario, facturación, CRM, pagos.',
        'Lógica de negocio hecha según sus reglas y su forma de trabajar.',
        'Integración con WhatsApp, correo y las herramientas que ya usa.',
        'Crece con su negocio: se agregan módulos cuando los necesite.',
      ],
      cta: 'Quiero una página modular',
    },
  ],
}
