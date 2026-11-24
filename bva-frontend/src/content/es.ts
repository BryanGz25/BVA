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
  blankPreview: {
    title: 'Pruebe su página blanca',
    description:
      'Arme en dos minutos una vista previa de su página blanca: elija su negocio, su marca, sus colores y sus productos.',
  },
  modularPlan: {
    title: 'Arme su página modular',
    description:
      'Active solo los módulos que su negocio necesita (citas, inventario, facturación, agentes de IA) y vea su mensualidad al instante.',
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
  /** Enlace a la vista previa interactiva (blanca) o al armado del plan (modular). */
  previewCta?: string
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
      previewCta: 'Pruébela en vivo',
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
      previewCta: 'Arme su plan mensual',
    },
  ],
}

/* ------------------------------------------------------------------ Vista previa: página blanca */

/** Un producto o servicio de la página de ejemplo. */
export type PreviewItem = { name: string; price: string }

/** Plantilla de partida por tipo de negocio. El cliente la cambia en cada paso. */
export type BusinessTemplate = {
  id: string
  label: string
  hint: string
  name: string
  headline: string
  lead: string
  ctaLabel: string
  itemsTitle: string
  items: readonly PreviewItem[]
  color: string
  font: string
  cover: string
  hours: string
  address: string
}

export const blankPreview = {
  hero: {
    eyebrow: 'Página blanca · vista previa',
    title: 'Arme su página en dos minutos',
    lead: 'Elija su tipo de negocio y personalícela paso a paso. Lo que cambie aquí se ve al instante, tal como lo verían sus clientes.',
    badges: ['Sin registro', 'Siete pasos guiados', 'Nada se envía hasta que usted lo decida'],
  },
  guide: {
    progress: (current: number, total: number) => `Paso ${current} de ${total}`,
    back: 'Atrás',
    next: 'Siguiente',
    restart: 'Empezar de nuevo',
    saved: 'Su avance se guarda en este navegador.',
    editing: 'Está editando',
    stepsNav: 'Pasos de la vista previa',
  },
  steps: [
    {
      id: 'negocio',
      title: '¿Qué tipo de negocio tiene?',
      short: 'Negocio',
      help: 'Partimos de una plantilla pensada para su rubro. Todo se puede cambiar después.',
      tip: 'Si su rubro no aparece, elija el más parecido: la estructura es la misma.',
    },
    {
      id: 'marca',
      title: 'Su marca',
      short: 'Marca',
      help: 'Escriba el nombre de su negocio y, si quiere, suba su logo.',
      tip: 'Sin logo, armamos uno con sus iniciales y su color.',
    },
    {
      id: 'colores',
      title: 'Colores y letra',
      short: 'Colores',
      help: 'Elija el color de su marca y el estilo de letra de los títulos.',
      tip: 'Ajustamos el texto de los botones para que siempre se lea bien.',
    },
    {
      id: 'textos',
      title: 'Portada',
      short: 'Portada',
      help: 'Lo primero que ve su cliente: una frase corta, una descripción y una foto.',
      tip: 'Las mejores frases dicen qué hace y para quién, en menos de ocho palabras.',
    },
    {
      id: 'servicios',
      title: 'Productos o servicios',
      short: 'Productos',
      help: 'Agregue lo que vende con su precio. Puede tener hasta seis.',
      tip: 'En la página real puede tener todos los que quiera, con foto.',
    },
    {
      id: 'contacto',
      title: 'Cómo lo contactan',
      short: 'Contacto',
      help: 'Su WhatsApp, horario y dirección. Así sus clientes le escriben con un toque.',
      tip: 'El botón verde abre WhatsApp con un mensaje listo para enviarle.',
    },
    {
      id: 'publicar',
      title: 'Revise y publique',
      short: 'Publicar',
      help: 'Así quedaría su página. Revise cada parte y publique la vista previa.',
      tip: 'Publicar aquí es una simulación: no se crea nada real ni se cobra.',
    },
  ],
  fields: {
    name: 'Nombre del negocio',
    logo: 'Logo (opcional)',
    logoButton: 'Subir logo',
    logoReplace: 'Cambiar logo',
    logoRemove: 'Quitar logo',
    logoHelp: 'PNG, JPG o SVG de hasta 2 MB. La imagen no sale de su navegador.',
    logoTooBig: 'El archivo pesa más de 2 MB. Pruebe con uno más liviano.',
    logoNotImage: 'Ese archivo no es una imagen.',
    shape: 'Forma del logo',
    shapes: { circle: 'Redondo', square: 'Cuadrado' },
    color: 'Color de la marca',
    customColor: 'Otro color',
    font: 'Letra de los títulos',
    headline: 'Frase principal',
    lead: 'Descripción corta',
    ctaLabel: 'Texto del botón',
    cover: 'Foto de portada',
    itemsTitle: 'Título de la sección',
    itemName: (n: number) => `Nombre ${n}`,
    itemPrice: (n: number) => `Precio ${n}`,
    addItem: 'Agregar otro',
    removeItem: (name: string) => `Quitar ${name || 'este producto'}`,
    whatsapp: 'WhatsApp (8 dígitos)',
    hours: 'Horario',
    address: 'Dirección',
  },
  errors: {
    name: 'Escriba el nombre de su negocio.',
    headline: 'Escriba una frase principal.',
    items: 'Cada producto necesita un nombre.',
    whatsapp: 'El WhatsApp debe tener 8 dígitos.',
  },
  colors: [
    { value: '#2f5bff', label: 'Azul' },
    { value: '#0f766e', label: 'Verde' },
    { value: '#e4572e', label: 'Naranja' },
    { value: '#8b5e3c', label: 'Café' },
    { value: '#b83280', label: 'Fucsia' },
    { value: '#0a0a0b', label: 'Negro' },
  ],
  fonts: [
    { id: 'moderna', label: 'Moderna' },
    { id: 'clasica', label: 'Clásica' },
    { id: 'amigable', label: 'Amigable' },
  ],
  covers: [
    { id: 'local', label: 'Atención en el local' },
    { id: 'equipo', label: 'Equipo de trabajo' },
    { id: 'acuerdo', label: 'Reunión y acuerdos' },
    { id: 'digital', label: 'Mundo digital' },
    { id: 'color', label: 'Fondo con su color' },
  ],
  frame: {
    devices: { desktop: 'Computadora', mobile: 'Celular' },
    deviceGroup: 'Ver la página en',
    label: (name: string) => `Vista previa de la página de ${name}`,
  },
  site: {
    nav: ['Inicio', 'Servicios', 'Contacto'],
    order: 'Pedir',
    contactTitle: 'Visítenos o escríbanos',
    hoursLabel: 'Horario',
    addressLabel: 'Dirección',
    whatsappLabel: 'WhatsApp',
    writeUs: 'Escríbanos por WhatsApp',
    noWhatsapp: 'Agregue su WhatsApp en el paso 6',
    footer: (name: string) => `© 2026 ${name}. Hecho con BVA.`,
  },
  publish: {
    summaryTitle: 'Su página tendrá',
    summary: {
      business: 'Plantilla',
      brand: 'Marca',
      color: 'Color',
      items: 'Productos',
      contact: 'WhatsApp',
      none: 'Sin agregar',
    },
    button: 'Publicar vista previa',
    stages: ['Optimizando imágenes…', 'Adaptando a celular…', 'Publicando su página…'],
    doneTitle: '¡Su página está lista!',
    doneText: 'Así se vería en línea. Si le gusta, la dejamos al aire con su dominio en pocos días.',
    urlLabel: 'Su dirección de ejemplo',
    want: 'Quiero esta página',
    keepEditing: 'Seguir editando',
    contactMessage: (summary: string) =>
      `Hola, armé una vista previa de la página blanca y me gustaría tenerla.\n\n${summary}`,
  },
  templates: [
    {
      id: 'cafeteria',
      label: 'Cafetería o restaurante',
      hint: 'Menú, pedidos y horario',
      name: 'Café La Esquina',
      headline: 'Café de altura, hecho con calma',
      lead: 'Granos de Tarrazú tostados cada semana. Pase a desayunar o pida para llevar por WhatsApp.',
      ctaLabel: 'Ver el menú',
      itemsTitle: 'Nuestro menú',
      items: [
        { name: 'Café chorreado', price: '₡1 500' },
        { name: 'Capuchino', price: '₡2 200' },
        { name: 'Queque de zanahoria', price: '₡1 800' },
      ],
      color: '#8b5e3c',
      font: 'clasica',
      cover: 'local',
      hours: 'Lunes a sábado, 7:00 a. m. a 6:00 p. m.',
      address: 'Barrio Escalante, San José',
    },
    {
      id: 'belleza',
      label: 'Salón de belleza o spa',
      hint: 'Servicios, precios y citas',
      name: 'Estudio Bella',
      headline: 'Su mejor versión, con cita en minutos',
      lead: 'Cortes, color y uñas con productos profesionales. Reserve su espacio por WhatsApp.',
      ctaLabel: 'Reservar cita',
      itemsTitle: 'Servicios',
      items: [
        { name: 'Corte y secado', price: '₡8 000' },
        { name: 'Manicure en gel', price: '₡6 500' },
        { name: 'Tinte completo', price: '₡18 000' },
      ],
      color: '#b83280',
      font: 'amigable',
      cover: 'color',
      hours: 'Martes a sábado, 9:00 a. m. a 7:00 p. m.',
      address: 'Centro de Heredia',
    },
    {
      id: 'taller',
      label: 'Taller o servicio técnico',
      hint: 'Trabajos, cotizaciones y ubicación',
      name: 'Taller Hermanos Mora',
      headline: 'Su carro en buenas manos',
      lead: 'Mecánica general, frenos y diagnóstico por computadora. Le enviamos la cotización por WhatsApp.',
      ctaLabel: 'Pedir cotización',
      itemsTitle: 'Trabajos',
      items: [
        { name: 'Cambio de aceite', price: 'Desde ₡25 000' },
        { name: 'Revisión de frenos', price: 'Desde ₡15 000' },
        { name: 'Diagnóstico por computadora', price: '₡20 000' },
      ],
      color: '#e4572e',
      font: 'moderna',
      cover: 'equipo',
      hours: 'Lunes a viernes, 8:00 a. m. a 5:00 p. m.',
      address: 'Alajuela centro, 200 m norte del parque',
    },
    {
      id: 'profesional',
      label: 'Servicios profesionales',
      hint: 'Asesorías, paquetes y consultas',
      name: 'Solís & Asociados',
      headline: 'Contabilidad clara para su pyme',
      lead: 'Declaraciones, planillas y asesoría tributaria con un precio fijo al mes.',
      ctaLabel: 'Agendar una consulta',
      itemsTitle: 'Planes',
      items: [
        { name: 'Plan emprendedor', price: '₡45 000 / mes' },
        { name: 'Plan pyme', price: '₡85 000 / mes' },
        { name: 'Consulta tributaria', price: '₡30 000' },
      ],
      color: '#0f766e',
      font: 'moderna',
      cover: 'acuerdo',
      hours: 'Lunes a viernes, 8:00 a. m. a 5:00 p. m.',
      address: 'Escazú, Plaza Itskatzú, oficina 12',
    },
  ] satisfies BusinessTemplate[],
}

/* ------------------------------------------------------------------ Página modular: plan mensual */

/** Un módulo que se activa en el panel del cliente. El precio vive en config/modularPlan.ts. */
export type PlanModule = {
  id: string
  group: 'operacion' | 'ventas' | 'ia'
  name: string
  summary: string
  metric: { label: string; value: string }
  sample: readonly string[]
}

/** Tipo de negocio con los módulos que le sugerimos activar primero. */
export type PlanBusiness = { id: string; label: string; hint: string; suggested: readonly string[] }

export const modularPlan = {
  hero: {
    eyebrow: 'Página modular · plan mensual',
    title: 'Pague solo por lo que usa',
    lead: 'Active los módulos que su negocio necesita y vea al instante cómo queda su panel y cuánto paga al mes.',
    badges: ['Mensualidad clara', 'Active o apague módulos cuando quiera', 'Sin permanencia'],
  },
  guide: {
    progress: (current: number, total: number) => `Paso ${current} de ${total}`,
    back: 'Atrás',
    next: 'Siguiente',
    restart: 'Empezar de nuevo',
    saved: 'Su plan se guarda en este navegador.',
    stepsNav: 'Pasos del plan',
    monthly: 'Su mensualidad',
    perMonth: '/ mes',
    modulesCount: (n: number) => (n === 1 ? '1 módulo activo' : `${n} módulos activos`),
  },
  steps: [
    {
      id: 'negocio',
      title: '¿Qué tipo de negocio tiene?',
      short: 'Negocio',
      help: 'Le sugerimos los módulos que más usan negocios como el suyo. Después puede cambiarlos.',
      tip: 'Todo plan incluye su sitio web y el panel de administración.',
    },
    {
      id: 'modulos',
      title: 'Active lo que necesita',
      short: 'Módulos',
      help: 'Cada módulo aparece en su panel y se suma a su mensualidad. Lo que no active, no lo paga.',
      tip: 'Empiece con pocos módulos: puede agregar más cuando su negocio crezca.',
    },
    {
      id: 'resumen',
      title: 'Su plan mensual',
      short: 'Resumen',
      help: 'Revise el detalle de su mensualidad. Si le gusta, le preparamos la cotización final.',
      tip: 'Sin permanencia: si apaga un módulo, deja de pagarlo desde el mes siguiente.',
    },
  ],
  errors: {
    business: 'Elija el tipo de negocio que más se parezca al suyo.',
    modules: 'Active al menos un módulo para armar su plan.',
  },
  groups: {
    operacion: 'Operación',
    ventas: 'Ventas y cobros',
    ia: 'Agentes de inteligencia artificial',
  },
  toggle: {
    on: 'Activo',
    off: 'Activar',
    suggested: 'Sugerido',
  },
  panel: {
    url: (slug: string) => `panel.bva.cr/${slug}`,
    label: 'Vista previa de su panel de administración',
    home: 'Inicio',
    business: 'Mi negocio',
    base: 'Sitio web y panel',
    baseSummary: 'Su página, usuarios y configuración. Siempre incluido.',
    baseMetric: { label: 'Visitas esta semana', value: '1 284' },
    empty: 'Active un módulo y aparecerá aquí, listo para usar.',
    justOn: 'Recién activado',
  },
  summary: {
    title: 'Detalle mensual',
    base: 'Sitio web y panel (incluido siempre)',
    total: 'Total mensual',
    note: 'Precios de referencia en colones, IVA no incluido. Le confirmamos la cotización final según su negocio.',
    want: 'Quiero este plan',
    change: 'Cambiar módulos',
    contactMessage: (summary: string) =>
      `Hola, armé un plan de página modular y me gustaría cotizarlo.\n\n${summary}`,
    lines: {
      business: 'Negocio',
      modules: 'Módulos',
      total: 'Mensualidad estimada',
    },
  },
  businesses: [
    { id: 'restaurante', label: 'Restaurante o cafetería', hint: 'Pedidos, cobros e inventario', suggested: ['tienda', 'pagos', 'inventario', 'atencion'] },
    { id: 'belleza', label: 'Salón de belleza o spa', hint: 'Citas, clientes y recordatorios', suggested: ['citas', 'clientes', 'pagos', 'atencion'] },
    { id: 'taller', label: 'Taller o servicio técnico', hint: 'Citas, repuestos y facturas', suggested: ['citas', 'clientes', 'inventario', 'facturacion'] },
    { id: 'tienda', label: 'Tienda o comercio', hint: 'Catálogo, ventas y redes', suggested: ['tienda', 'inventario', 'pagos', 'facturacion', 'redes'] },
    { id: 'profesional', label: 'Servicios profesionales', hint: 'Consultas, clientes y reportes', suggested: ['citas', 'clientes', 'facturacion', 'reportes'] },
    { id: 'otro', label: 'Otro tipo de negocio', hint: 'Elija usted cada módulo', suggested: [] },
  ] satisfies PlanBusiness[],
  modules: [
    {
      id: 'citas',
      group: 'operacion',
      name: 'Citas y reservas',
      summary: 'Agenda en línea con recordatorios automáticos por WhatsApp.',
      metric: { label: 'Citas hoy', value: '12' },
      sample: ['9:00 · Ana Rojas · Corte', '10:30 · Luis Mora · Revisión', '13:00 · Carla Solís · Consulta'],
    },
    {
      id: 'clientes',
      group: 'operacion',
      name: 'Clientes (CRM)',
      summary: 'Historial, notas y seguimiento de cada cliente.',
      metric: { label: 'Clientes activos', value: '248' },
      sample: ['Ana Rojas · cliente frecuente', 'Luis Mora · cotización enviada', 'Carla Solís · cliente nueva'],
    },
    {
      id: 'inventario',
      group: 'operacion',
      name: 'Inventario',
      summary: 'Existencias, alertas de bajo inventario y movimientos.',
      metric: { label: 'Productos', value: '86' },
      sample: ['Café molido 1 kg · 4 unidades (bajo)', 'Vasos 12 oz · 320 unidades', 'Leche de almendra · 18 unidades'],
    },
    {
      id: 'personal',
      group: 'operacion',
      name: 'Personal y horarios',
      summary: 'Turnos, asistencia y datos para la planilla.',
      metric: { label: 'En turno ahora', value: '5' },
      sample: ['María · 7:00 a 15:00', 'José · 11:00 a 19:00', 'Elena · día libre'],
    },
    {
      id: 'tienda',
      group: 'ventas',
      name: 'Tienda en línea',
      summary: 'Catálogo con carrito y pedidos desde su sitio o WhatsApp.',
      metric: { label: 'Pedidos hoy', value: '9' },
      sample: ['Pedido 1043 · ₡12 500 · en preparación', 'Pedido 1042 · ₡8 900 · entregado', 'Pedido 1041 · ₡21 300 · entregado'],
    },
    {
      id: 'pagos',
      group: 'ventas',
      name: 'Pagos en línea',
      summary: 'Cobros con tarjeta y SINPE Móvil, conciliados en el panel.',
      metric: { label: 'Cobrado hoy', value: '₡184 000' },
      sample: ['SINPE · Ana Rojas · ₡8 000', 'Tarjeta · Pedido 1043 · ₡12 500', 'SINPE · Luis Mora · ₡25 000'],
    },
    {
      id: 'facturacion',
      group: 'ventas',
      name: 'Facturación electrónica',
      summary: 'Facturas válidas ante Hacienda, desde el panel.',
      metric: { label: 'Facturas del mes', value: '132' },
      sample: ['FE-00132 · ₡25 000 · aceptada', 'FE-00131 · ₡8 900 · aceptada', 'FE-00130 · ₡12 500 · aceptada'],
    },
    {
      id: 'reportes',
      group: 'ventas',
      name: 'Reportes',
      summary: 'Ventas, clientes y desempeño en un vistazo.',
      metric: { label: 'Ventas de la semana', value: '+18 %' },
      sample: ['Mejor día: viernes', 'Producto estrella: capuchino', 'Ticket promedio: ₡6 400'],
    },
    {
      id: 'atencion',
      group: 'ia',
      name: 'Agente de atención al cliente',
      summary: 'Responde en WhatsApp y en su sitio las 24 horas, con la información de su negocio.',
      metric: { label: 'Conversaciones hoy', value: '37' },
      sample: ['«¿Abren el domingo?» · respondida', '«Quiero una cita» · agendada', '«¿Cuánto cuesta el corte?» · respondida'],
    },
    {
      id: 'redes',
      group: 'ia',
      name: 'Agente de redes sociales',
      summary: 'Propone y programa publicaciones con el estilo de su marca.',
      metric: { label: 'Publicaciones programadas', value: '6' },
      sample: ['Martes · Promoción 2x1', 'Jueves · Detrás de cámaras', 'Sábado · Novedades de la semana'],
    },
    {
      id: 'analista',
      group: 'ia',
      name: 'Agente analista',
      summary: 'Le explica sus números en palabras simples y le sugiere qué hacer.',
      metric: { label: 'Sugerencias nuevas', value: '3' },
      sample: ['Los martes vende 30 % menos: pruebe una promoción', 'El café molido se agota cada 12 días', '5 clientes no vuelven hace 2 meses'],
    },
  ] satisfies PlanModule[],
}
