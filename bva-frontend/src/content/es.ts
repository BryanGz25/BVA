/**
 * Textos visibles del sitio en español.
 * Centralizados aquí para poder traducirlos cuando BVA salga de Costa Rica.
 */
import { LEGAL } from '../config/legal'
import { TRIAL_DAYS } from '../config/pricing'
import { ANALYTICS, RESPONSE_TIME } from '../config/site'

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
  exampleNote:
    'Demostración con cifras de ejemplo: los nombres, montos y mensajes que ve no son de clientes reales. La plataforma está en construcción.',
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
    trackTitle: '¿Ya nos envió una solicitud?',
    trackText: 'Vea en qué va y escríbanos sobre ella con su código de seguimiento.',
    track: 'Consultar el estado de mi solicitud',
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
    sent: `Recibimos su solicitud. Le respondemos en ${RESPONSE_TIME} al correo que dejó.`,
    error: 'No se pudo enviar. Revise su conexión e inténtelo de nuevo.',
    errorEmail: (email: string) => `También puede escribirnos a ${email}.`,
    /** Etiqueta del campo trampa para bots (las personas no lo ven). */
    honeypot: 'No llenar este campo',
    purpose:
      'Usamos su nombre y correo para responderle. No los compartimos ni enviamos publicidad.',
    terms: 'Leí y acepto los términos y condiciones de contratación.',
    termsHelp: 'Enviar esta solicitud no le cobra nada: el contrato empieza solo cuando acepte la propuesta escrita.',
    termsLink: 'Ver términos y condiciones',
    submitPurchase: 'Enviar mi solicitud',
    submitIdea: 'Enviar mi idea',
  },
  /** Aviso arriba del formulario cuando la persona viene de armar una página. */
  purchase: {
    eyebrow: 'Está a un paso',
    title: (offering: string) => `Solicitud de ${offering}`,
    text: `Ya escribimos en el mensaje lo que armó. Complete sus datos y envíelo: en ${RESPONSE_TIME} le contactamos para confirmar y le enviamos una propuesta escrita, sin compromiso.`,
    offerings: { white_page: 'página blanca', modular: 'página modular', custom: 'solución a la medida', agents: 'agentes de IA' },
    back: { white_page: 'Volver a mi página', modular: 'Volver a mi plan', custom: 'Volver a mi idea', agents: 'Volver a los agentes' },
  },
  /** Pantalla que reemplaza al formulario cuando la solicitud llegó. */
  success: {
    title: '¡Listo! Recibimos su solicitud',
    text: (email: string) =>
      email ? `Tendrá una respuesta en ${RESPONSE_TIME}: le escribiremos a ${email}.` : `Tendrá una respuesta en ${RESPONSE_TIME}.`,
    codeLabel: 'Su código de seguimiento',
    codeHelp: 'Guárdelo: con este código y su correo puede ver en qué va su solicitud cuando quiera.',
    copy: 'Copiar código',
    copied: 'Código copiado',
    track: 'Ver el estado de mi solicitud',
    another: 'Enviar otra solicitud',
  },
}

/* ------------------------------------------------------------------ Qué pasa después de pedir una página */

/** Etapas del servicio, de la solicitud al acompañamiento. Se muestran en el asistente, al enviar y en /seguimiento. */
export const journey = {
  title: '¿Qué pasa después de pedirla?',
  lead: 'Así es el camino, sin sorpresas. Usted puede ver en qué etapa va con su código de seguimiento.',
  steps: [
    {
      id: 'recibida',
      title: 'Recibimos su solicitud',
      text: 'Le damos un código para que vea en qué va. No se cobra nada.',
      when: 'Al instante',
    },
    {
      id: 'propuesta',
      title: 'Le contactamos con una propuesta',
      text: 'Confirmamos lo que necesita y le enviamos por escrito el detalle, el precio y el plazo.',
      when: `En ${RESPONSE_TIME}`,
    },
    {
      id: 'armado',
      title: 'Armamos su página con usted',
      text: 'Con su marca, sus textos y sus módulos. Usted la revisa y nos pide los cambios que quiera.',
      when: 'En pocos días',
    },
    {
      id: 'publicada',
      title: 'La publicamos y le enseñamos a usarla',
      text: `Le damos acceso a su panel con una guía corta. Empiezan sus ${TRIAL_DAYS} días de prueba gratis.`,
      when: 'Cuando usted la aprueba',
    },
    {
      id: 'acompanamiento',
      title: 'Le acompañamos cada mes',
      text: 'Soporte por WhatsApp, respaldos diarios y ajustes cuando su negocio crezca.',
      when: 'Mientras sea cliente',
    },
  ],
  now: 'Etapa actual',
  done: 'Completada',
}

export const tracking = {
  eyebrow: 'Seguimiento',
  lead: 'Escriba el código que le dimos al enviar su solicitud y el correo que usó. Le mostramos en qué etapa va.',
  code: 'Código de seguimiento',
  codePlaceholder: 'BVA-12-ABCD2345',
  codeHelp: 'Lo recibió al enviar la solicitud. Empieza con «BVA-».',
  email: 'Correo con que envió la solicitud',
  submit: 'Ver estado',
  searching: 'Buscando…',
  required: 'Escriba su código y su correo.',
  notFound: 'No encontramos una solicitud con ese código y ese correo. Revise que estén bien escritos.',
  error: 'No pudimos consultar ahora. Revise su conexión e inténtelo de nuevo.',
  resultTitle: (code: string) => `Solicitud ${code}`,
  sentOn: (date: string) => `Enviada el ${date}`,
  updatedOn: (date: string) => `Última novedad: ${date}`,
  offerings: { white_page: 'Página blanca', modular: 'Página modular', none: 'Consulta general' },
  statuses: {
    new: { label: 'Recibida', text: 'Su solicitud llegó bien. Pronto le contactamos para confirmar los detalles.' },
    in_progress: { label: 'En proceso', text: 'Ya estamos trabajando en su solicitud: revise su correo o WhatsApp por si le pedimos algo.' },
    won: { label: 'Contratada', text: '¡Bienvenido! Estamos preparando su página y le avisaremos para revisarla juntos.' },
    lost: { label: 'Cerrada', text: 'Esta solicitud se cerró sin contratar. Si cambió de idea, puede enviarnos una nueva cuando quiera.' },
    closed: { label: 'Cerrada', text: 'Esta solicitud está cerrada. Si necesita algo más, escríbanos.' },
  },
  help: '¿Perdió su código? Escríbanos por WhatsApp o al correo y se lo reenviamos.',
  /** Cuando no hay WhatsApp configurado. */
  helpEmail: '¿Perdió su código? Escríbanos al correo y se lo reenviamos.',
  whatsappMessage: 'Hola BVA, perdí mi código de seguimiento.',
  newRequest: 'Enviar una solicitud nueva',
  thread: {
    title: 'Conversación',
    lead: 'Aquí ve lo que nos escribió y nuestras respuestas. Si necesita agregar algo, escríbalo abajo.',
    original: 'Su solicitud',
    you: 'Usted',
    bva: 'Equipo BVA',
    empty: 'Aún no le hemos respondido por aquí. Cuando lo hagamos, le avisamos por correo.',
    label: 'Escribir un mensaje sobre esta solicitud',
    send: 'Enviar mensaje',
    sending: 'Enviando…',
    sent: 'Mensaje enviado. Le responderemos por aquí y le avisaremos por correo.',
    closed: 'Esta solicitud está cerrada y ya no recibe mensajes. Si necesita algo más, envíe una solicitud nueva.',
    errors: {
      closed: 'Esta solicitud se cerró. Envíe una solicitud nueva si necesita algo más.',
      limit: 'No pudimos enviarlo: escribió muchas veces seguidas o llegó al máximo de mensajes. Inténtelo más tarde o escríbanos por correo.',
      error: 'No pudimos enviar su mensaje. Revise su conexión e inténtelo de nuevo.',
    },
  },
}

/* ------------------------------------------------------------------ Recorrido guiado de los asistentes */

/** Un paso del recorrido: `target` es el valor de `data-tour` del elemento que se resalta. */
export type TourStep = { target: string; title: string; text: string }

export const tour = {
  offerTitle: '¿Primera vez aquí?',
  offerText: 'Le mostramos cómo funciona en 30 segundos. Puede saltarlo cuando quiera.',
  start: 'Ver cómo funciona',
  later: 'Ahora no',
  replay: '¿Cómo funciona?',
  next: 'Siguiente',
  back: 'Atrás',
  finish: '¡Empezar!',
  skip: 'Saltar',
  counter: (current: number, total: number) => `${current} de ${total}`,
  label: 'Recorrido guiado',
  blank: [
    {
      target: 'pasos',
      title: 'Ocho pasos cortos',
      text: 'Aquí ve en qué paso va. Puede volver a cualquier paso que ya visitó con un toque.',
    },
    {
      target: 'paso',
      title: 'Complete cada paso',
      text: 'Elija opciones o escriba sus datos. No hay respuestas incorrectas: todo se puede cambiar después.',
    },
    {
      target: 'vista',
      title: 'Su página, en vivo',
      text: 'Cada cambio se ve al instante, tal como la verían sus clientes. Toque la marca, la portada o los productos para editarlos directo.',
    },
    {
      target: 'acciones',
      title: 'Avance a su ritmo',
      text: 'Con «Siguiente» pasa al próximo paso. Si falta algo, le decimos qué es.',
    },
    {
      target: 'guardado',
      title: 'No pierde nada',
      text: 'Su avance se guarda solo en este navegador: puede cerrar y seguir después. Nada se nos envía hasta que usted lo pida.',
    },
    {
      target: 'paso',
      title: 'Al final: publíquela y pídala',
      text: 'En el último paso elige su plan y ve su página «publicada» (es una simulación gratis). Si le gusta, nos la pide y le damos un código para seguir su solicitud.',
    },
  ] satisfies TourStep[],
  modular: [
    {
      target: 'pasos',
      title: 'Cinco pasos para su plan',
      text: 'Aquí ve en qué paso va. Puede volver a cualquier paso que ya visitó.',
    },
    {
      target: 'paso',
      title: 'Elija lo que su negocio necesita',
      text: 'Primero su tipo de negocio, luego una plantilla y después los módulos. Le sugerimos los que más usan negocios como el suyo.',
    },
    {
      target: 'vista',
      title: 'Este es su panel',
      text: 'Así se verá el panel donde administra su negocio. Toque «Probar» en cualquier módulo para usarlo de verdad, aquí mismo.',
    },
    {
      target: 'total',
      title: 'Su mensualidad, siempre a la vista',
      text: 'Cambia al instante cuando activa o apaga un módulo. Desde 3 módulos tiene descuento y nunca pasa del tope mensual.',
    },
    {
      target: 'guardado',
      title: 'No pierde nada',
      text: 'Su plan se guarda en este navegador. Puede cerrar y seguir después; nada se nos envía hasta que usted lo pida.',
    },
    {
      target: 'acciones',
      title: 'Al final: pídalo sin compromiso',
      text: 'En el último paso ve el detalle de su mensualidad. Si le gusta, nos lo pide y le damos un código para seguir su solicitud.',
    },
  ] satisfies TourStep[],
  gallery: [
    {
      target: 'filtros',
      title: 'Filtre por lo que busca',
      text: 'Elija página blanca o modular y su tipo de negocio. Los ejemplos cambian al instante.',
    },
    {
      target: 'ejemplo',
      title: 'Cada ejemplo es una página real',
      text: 'Toque la miniatura o «Ver en grande» para recorrerla completa, en computadora o en celular.',
    },
    {
      target: 'usar',
      title: 'Empiece desde el que le guste',
      text: '«Usar este ejemplo» abre el asistente con ese diseño ya armado: solo cambia su marca, textos y fotos.',
    },
    {
      target: 'idea',
      title: '¿Necesita algo distinto?',
      text: 'Si ningún ejemplo encaja, cuéntenos su idea y la diseñamos con usted.',
    },
  ] satisfies TourStep[],
  agents: [
    {
      target: 'membresia',
      title: 'Una membresía aparte',
      text: 'Los agentes se pagan por mes, por agente o en paquete, y se suman a cualquier página o sistema.',
    },
    {
      target: 'sectores',
      title: 'Vea los de su sector',
      text: 'Elija su tipo de negocio para ver los agentes que más le sirven.',
    },
    {
      target: 'catalogo',
      title: 'Qué hace cada uno',
      text: 'Cada tarjeta dice qué tarea resuelve, cuánto cuesta y cuántas ejecuciones incluye al mes.',
    },
    {
      target: 'paquetes',
      title: 'Ahorre con un paquete',
      text: 'Varios agentes de su sector juntos, con descuento.',
    },
    {
      target: 'responsable',
      title: 'Siempre con una persona al mando',
      text: 'Usted decide qué hace cada agente, y lo importante siempre lo revisa alguien de su negocio.',
    },
  ] satisfies TourStep[],
}

export const login = {
  eyebrow: 'Acceso',
  title: 'Bienvenido de vuelta',
  lead: 'Su panel se enciende mientras escribe. Ingrese con su negocio, su correo y su contraseña.',
  tabs: { nav: 'Tipo de acceso', login: 'Ingresar', register: 'Crear cuenta' },
  pass: {
    host: 'panel.bva.cr/',
    bvaHost: 'admin.bva.cr',
    placeholderSlug: 'su-negocio',
    placeholderName: 'Su negocio',
    bvaName: 'Equipo BVA',
    person: 'Su usuario',
    states: {
      idle: 'Esperando sus datos',
      ready: 'Todo listo',
      sending: 'Verificando…',
      ok: 'Acceso concedido',
      error: 'Revise sus datos',
    },
    trial: `${TRIAL_DAYS} días gratis`,
    secure: 'Conexión cifrada · se cierra tras 5 min sin uso',
    /** Panel en miniatura que se enciende por partes mientras la persona escribe. */
    panel: {
      nav: ['Inicio', 'Clientes', 'Citas', 'Ventas', 'Agentes IA'],
      greeting: (name: string) => `Hola, ${name}`,
      today: 'Así va su negocio hoy',
      kpis: [
        { label: 'Citas hoy', value: '12' },
        { label: 'Ventas del mes', value: '₡1,2 M' },
        { label: 'Clientes nuevos', value: '+18' },
      ],
      chart: 'Ventas de la semana',
      days: ['L', 'K', 'M', 'J', 'V', 'S', 'D'],
      on: 'Panel encendido',
      hint: 'Mueva el mouse sobre el panel: cada dato que escribe enciende una parte.',
    },
  },
  form: {
    email: 'Correo',
    password: 'Contraseña',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    capsLock: 'Las mayúsculas están activadas',
    submit: 'Ingresar',
    sending: 'Ingresando…',
    ok: 'Sesión iniciada. Por seguridad se cierra tras 5 minutos sin actividad.',
    invalid: 'No fue posible iniciar sesión. Revise sus datos o contacte al administrador.',
    tooMany: 'Demasiados intentos. Intente de nuevo en unos minutos.',
    network: 'No se pudo conectar con el servidor. Revise su conexión e inténtelo de nuevo.',
    required: 'Escriba su correo y su contraseña.',
    choose: 'Su correo tiene cuenta en más de un negocio. Elija a cuál quiere entrar.',
    chooseLabel: '¿A qué negocio entra?',
  },
  /** Verificación en dos pasos del equipo de BVA: código de la app autenticadora. */
  twoStep: {
    title: 'Verificación en dos pasos',
    verifyLead: 'Abra su app autenticadora e ingrese el código de 6 dígitos de BVA.',
    codeLabel: 'Código de 6 dígitos',
    recoveryLabel: 'Código de recuperación',
    recoveryLead: 'Ingrese uno de los códigos de recuperación que guardó (por ejemplo, ABCD-2345). Cada código sirve una sola vez.',
    useRecovery: 'Usar un código de recuperación',
    useApp: 'Usar el código de mi app',
    submit: 'Verificar',
    verifying: 'Verificando…',
    invalid: 'El código no es válido o ya venció. Revíselo o vuelva a iniciar sesión.',
    tooMany: 'Demasiados intentos. Intente de nuevo en unos minutos.',
    back: 'Volver al inicio de sesión',
    setup: {
      title: 'Configure su app autenticadora',
      lead: 'Para proteger la administración, la verificación en dos pasos es obligatoria. Se configura una sola vez.',
      step1: '1. Abra su app autenticadora (Google Authenticator, Authy, 1Password…) y toque «Agregar» o «+».',
      step2: '2. Escanee este código QR con la app:',
      qrLabel: 'Código QR para agregar BVA a su app autenticadora',
      orKey: 'Si no puede escanearlo, elija «Ingresar una clave de configuración» y escriba esta clave:',
      keyLabel: 'Clave de configuración',
      copy: 'Copiar clave',
      copied: 'Clave copiada',
      uriLabel: 'O pegue esta dirección en su app:',
      step3: '3. Escriba aquí el código de 6 dígitos que muestra la app.',
      loading: 'Preparando la clave…',
      loadFailed: 'No se pudo preparar la clave. Vuelva a iniciar sesión.',
      confirm: 'Activar y entrar',
    },
    recovery: {
      title: 'Guarde sus códigos de recuperación',
      lead: 'Si pierde su teléfono, estos códigos son la única forma de entrar sin la app. Cada uno sirve una sola vez y no se volverán a mostrar.',
      list: 'Códigos de recuperación',
      copy: 'Copiar códigos',
      copied: 'Códigos copiados',
      download: 'Descargar',
      file: 'codigos-de-recuperacion-bva.txt',
      saved: 'Ya guardé mis códigos en un lugar seguro',
      continue: 'Continuar al panel',
    },
  },
  /** «Continuar con Google» y el código que llega al correo. */
  google: {
    button: 'Continuar con Google',
    or: 'o',
    failed: 'No fue posible iniciar sesión con Google. Intente de nuevo o use su contraseña.',
    chooseTitle: 'Elija su negocio',
    chooseLead: 'Su correo tiene cuenta en más de un negocio. Elija a cuál quiere entrar.',
    codeTitle: 'Revise su correo',
    codeLead: (email: string) => `Enviamos un código de 6 dígitos a ${email}. Escríbalo aquí para terminar de ingresar.`,
    codeLabel: 'Código del correo',
    submit: 'Verificar',
    verifying: 'Verificando…',
    invalid: 'El código no es válido o ya venció. Revíselo o vuelva a empezar con Google.',
    tooMany: 'Demasiados intentos. Intente de nuevo en unos minutos.',
    resend: 'Enviar otro código',
    resendIn: (seconds: number) => `Podrá pedir otro código en ${seconds} s`,
    resent: 'Le enviamos otro código.',
    resendLimit: 'Ya pidió varios códigos. Vuelva a empezar con Google.',
    network: 'No se pudo conectar con el servidor. Revise su conexión e inténtelo de nuevo.',
    back: 'Cancelar y volver',
  },
}

/* ------------------------------------------------------------------ Página pública de una empresa (/sitio/:slug) */

export const tenantSite = {
  loadingTitle: 'Cargando…',
  description: (name: string) => `${name}: conozca sus servicios y escríbales directamente.`,
  notFound: 'Esta página no existe o no está disponible',
  error: 'No pudimos cargar esta página',
  help: 'Revise la dirección o inténtelo de nuevo en unos minutos.',
  back: 'Ir a BVA Business Solutions',
}

/* ------------------------------------------------------------------ Panel de empresas (/panel) */

export const panel = {
  subscriptionInactive: 'Su empresa necesita una suscripción vigente para realizar esta operación. Revise Plan o pídale a la persona dueña de la cuenta que lo revise. Usted puede seguir consultando y exportando sus datos.',
  title: 'Panel de su empresa',
  description: 'Administre su página, vea las solicitudes de sus clientes, su equipo y sus datos.',
  checking: 'Verificando su sesión…',
  error: 'No pudimos cargar su panel. Revise su conexión e inténtelo de nuevo.',
  retry: 'Reintentar',
  signedIn: (name: string, role: string) => `${name} · ${role}`,
  sessionNote: 'Por seguridad, la sesión se cierra tras 5 minutos sin actividad.',
  logout: 'Cerrar sesión',
  nav: 'Secciones del panel',
  tabs: { inicio: 'Inicio', solicitudes: 'Solicitudes', whatsapp: 'WhatsApp', archivos: 'Archivos', modulos: 'Módulos', agentes: 'Tienda de agentes', equipo: 'Equipo', marca: 'Marca', privacidad: 'Mis datos y privacidad',
 soporte: 'Soporte' },
  groups: { negocio: 'Su negocio', agentes: 'Agentes de IA', cuenta: 'Su cuenta con BVA', ajustes: 'Configuración' },
  whatsapp: {
    /** Lo que hizo el bot con un mensaje del cliente que todavía espera a una persona. */
    bot: {
      pending: 'Sin responder', processing: 'El bot lo está respondiendo', sent: 'Respondido por el bot', review: 'El bot pidió revisión',
      failed: 'El bot no pudo responder', disabled: 'Bot apagado', uncertain: 'No se sabe si el bot respondió',
    },
    chats: {
      title: 'Chats de WhatsApp',
      lead: 'Las conversaciones de su número. El bot responde solo; cuando una persona contesta desde aquí, el bot se pausa en ese chat.',
      list: 'Conversaciones',
      empty: 'Todavía no hay chats. Aparecen cuando alguien le escribe a su número.',
      pick: 'Elija un chat para ver la conversación.',
      back: '← Chats',
      unknown: 'Contacto de WhatsApp',
      toAttend: (n: number) => (n === 1 ? '1 por atender' : `${n} por atender`),
      pausedBadge: 'Bot en pausa',
      pause: 'Pausar el bot',
      resume: 'Reactivar el bot',
      pausedHelp: 'El bot está en pausa en este chat: los mensajes esperan a una persona.',
      markHandled: 'Marcar atendido',
      older: 'Ver mensajes anteriores',
      placeholder: 'Escriba una respuesta…',
      send: 'Enviar',
      sent: 'Mensaje enviado.',
      paused: 'Bot en pausa en este chat.',
      resumed: 'El bot vuelve a responder en este chat.',
      handled: 'Chat marcado como atendido.',
      failed: 'No se pudo completar. Inténtelo de nuevo.',
      senders: { customer: 'Cliente', bot: '🤖 Bot', person: 'Equipo · panel', phone: 'Equipo · teléfono' },
      thread: (name: string) => `Conversación con ${name}`,
      filters: { all: 'Todos', person: 'Necesitan una persona', ai: 'Respondidos por la IA' },
      filtersLabel: 'Filtrar conversaciones',
      noMatches: 'No hay chats en este filtro.',
      /** Lo que entendió la IA que quiere el cliente. */
      intents: { consulta: '💬 Consulta', cita: '📅 Cita', compra: '🛒 Compra', queja: '⚠️ Queja', otro: '💬 Otro' } as Record<string, string>,
      aiNote: 'La IA lo dejó para una persona:',
      suggestion: 'Respuesta sugerida por la IA',
      useSuggestion: 'Usar esta respuesta',
    },
    rules: {
      title: 'Respuestas automáticas',
      lead: 'Si un mensaje contiene la palabra o frase clave, el bot envía la respuesta fija, sin usar IA. Sirven para horarios, ubicación o precios.',
      contains: 'Palabra o frase clave',
      reply: 'Respuesta fija',
      create: 'Agregar respuesta',
      save: 'Guardar cambios',
      cancel: 'Cancelar edición',
      edit: 'Editar',
      remove: 'Eliminar',
      confirm: (key: string) => `¿Eliminar la respuesta para «${key}»?`,
      yes: 'Sí, eliminar',
      no: 'No',
      when: 'Si contiene',
      answer: 'Responde',
      empty: 'Todavía no hay respuestas automáticas.',
      created: 'Respuesta agregada.',
      updated: 'Respuesta actualizada.',
      removed: 'Respuesta eliminada.',
      failed: 'No se pudo guardar la respuesta. Inténtelo de nuevo.',
    },
    connection: {
      title: 'Número de WhatsApp',
      lead: 'El número en el que su bot recibe y responde mensajes. Use un número dedicado al negocio: WhatsApp puede bloquear un número que detecte automatizado.',
      off: (price: string) => `El servicio de WhatsApp no está activo. Cuesta ${price} + IVA al mes; solicítelo a BVA para conectar su número.`,
      offAdmin: 'Active el servicio para conectar un número.',
      notConfigured: 'WhatsApp todavía no está disponible en el servidor.',
      unreachable: 'El servicio de WhatsApp no responde en este momento.',
      retry: 'Volver a intentar',
      connect: 'Conectar número',
      connectLead: 'Al conectar aparece un código QR para vincular el teléfono.',
      starting: 'Preparando la conexión…',
      scan: 'Escanee el código con el teléfono del número',
      steps: ['Abra WhatsApp en el teléfono.', 'Toque Dispositivos vinculados y luego Vincular un dispositivo.', 'Apunte la cámara a este código. Se renueva solo cada pocos segundos.'],
      qrAlt: 'Código QR para vincular WhatsApp',
      qrWaiting: 'Generando el código…',
      connected: (phone: string) => `Conectado: ${phone}`,
      connectedAs: (name: string) => `Nombre en WhatsApp: ${name}`,
      disconnect: 'Desconectar número',
      confirm: '¿Desconectar el número? El bot dejará de responder hasta que vuelva a conectarlo.',
      yes: 'Sí, desconectar',
      no: 'No',
      purpose: 'Función del bot',
      purposes: { support: 'Atención al cliente', sales: 'Ventas y cotizaciones' },
      started: 'Listo: escanee el código QR.',
      disconnected: 'Número desconectado.',
      purposeSaved: 'Función del bot actualizada.',
      failed: 'No se pudo completar. Inténtelo de nuevo.',
    },
  },
  files: {
    title: 'Archivos de su empresa',
    lead: 'Facturas, comprobantes e imágenes que usa con sus agentes de IA. PDF, PNG, JPG o XML de hasta 2 MB.',
    choose: 'Subir un archivo',
    uploading: 'Subiendo…',
    viewerNote: 'Como auditor puede ver la lista, pero no subir ni descargar archivos.',
    empty: 'Todavía no hay archivos.',
    unknown: 'Sin nombre disponible',
    download: 'Descargar',
    downloading: 'Descargando…',
    remove: 'Eliminar',
    confirm: (name: string) => `¿Eliminar «${name}»? No se puede deshacer.`,
    yes: 'Sí, eliminar',
    no: 'No',
    uploaded: (name: string) => `«${name}» se subió.`,
    removed: (name: string) => `«${name}» se eliminó.`,
    failed: 'No se pudo completar. Inténtelo de nuevo.',
    downloadFailed: 'No se pudo descargar el archivo. Inténtelo de nuevo.',
    problems: {
      empty: 'El archivo está vacío.',
      tooBig: 'El archivo pasa de 2 MB.',
      type: 'Solo se aceptan archivos PDF, PNG, JPG o XML.',
    },
  },
  branding: {
    title: 'Marca de su empresa',
    lead: 'El color y el logo con que se identifica su página.',
    color: 'Color principal (#RRGGBB)',
    picker: 'Elegir el color',
    logo: 'Dirección del logo (https). Déjela vacía para quitarlo.',
    note: 'El cambio puede tardar unos minutos en verse en su página pública.',
    save: 'Guardar marca',
    saving: 'Guardando…',
    saved: 'Marca actualizada.',
    badColor: 'Escriba el color con el formato #RRGGBB.',
    badLogo: 'La dirección del logo debe empezar con https://',
    decorTitle: 'Decoración de temporada',
    decorLead: 'Adorne su página en las festividades: banderines el 15 de septiembre, luces en Navidad y más. Elija «Según el calendario» y se pone y se quita sola.',
  },
  agents: {
    title: 'Agentes de inteligencia artificial',
    lead: 'Los agentes de su empresa. Cada ejecución queda registrada y lo delicado queda en «revisar» para que una persona lo apruebe.',
    notConfigured: 'Aquí ve los agentes de su empresa. Para usarlos, BVA activa la conexión con el proveedor de IA; mientras tanto puede ver su catálogo y su bitácora.',
    empty: 'No hay agentes disponibles para su empresa.',
    count: (licensed: number, total: number) => `${licensed} con licencia de ${total} disponibles`,
    licensed: 'Con licencia',
    notLicensed: 'Sin licencia',
    try: 'Probar este agente',
    close: 'Cerrar',
    input: 'Entrada del agente (JSON). Viene con un ejemplo listo para probar.',
    formTitle: 'Datos para el agente',
    advanced: 'Editar la entrada como JSON (avanzado)',
    backToForm: 'Volver al formulario',
    missing: (labels: string[]) => `Complete: ${labels.join(', ')}.`,
    resultTitle: 'Resultado',
    reviewNote: 'Queda para revisión:',
    copy: 'Copiar',
    copied: 'Copiado',
    technical: 'Ver datos técnicos',
    hideTechnical: 'Ocultar datos técnicos',
    triggers: { user: 'Panel', token: 'Automatización', whatsapp: 'WhatsApp' },
    output: {
      yes: 'Sí',
      no: 'No',
      none: 'Ninguno',
      keys: {
        respuesta: 'Respuesta', resumen: 'Resumen', mensajes: 'Mensajes', mensaje: 'Mensaje', sinContacto: 'Sin teléfono',
        recordatorios: 'Recordatorios', totalVencidoCRC: 'Total vencido en colones', totalesPorMoneda: 'Vencido por moneda',
        avisos: 'Avisos', alertas: 'Alertas', recomendaciones: 'Recomendaciones', hallazgos: 'Hallazgos', metricas: 'Métricas',
        seguimientos: 'Seguimientos', reponer: 'Reponer', sinMovimiento: 'Sin movimiento', rutas: 'Rutas', sinAsignar: 'Sin asignar',
        propiedades: 'Propiedades', huecos: 'Huecos', promociones: 'Promociones', publicaciones: 'Publicaciones', clientes: 'Clientes',
        fuentes: 'Fuentes', sinInformacion: 'Sin información', escalar: 'Pasar a una persona', motivoEscalamiento: 'Motivo',
        intencion: 'Intención', prospectoId: 'Prospecto registrado', esFactura: '¿Es una factura?', proveedor: 'Proveedor',
        numero: 'Número', clave: 'Clave de Hacienda', fecha: 'Fecha', moneda: 'Moneda', lineas: 'Líneas', subtotal: 'Subtotal',
        impuesto: 'Impuesto', total: 'Total', observaciones: 'Observaciones', ingresos: 'Ingresos', impuestos: 'Impuestos',
        pedidos: 'Pedidos', titulo: 'Título', texto: 'Texto', guion: 'Guion', llamadoAccion: 'Llamado a la acción',
        promptImagen: 'Idea de imagen', hashtags: 'Hashtags', articulos: 'Base legal', accionesSugeridas: 'Acciones sugeridas',
        requiereAbogado: 'Requiere abogado', riesgos: 'Riesgos', referencias: 'Referencias', requiereRevisionLegal: 'Requiere revisión legal',
        telefono: 'Teléfono', canal: 'Canal', tono: 'Tono', prioridad: 'Prioridad', siguientePaso: 'Siguiente paso',
        existencias: 'Existencias', ventaDiaria: 'Venta diaria', diasRestantes: 'Días restantes', cantidadSugerida: 'Cantidad sugerida',
        despachos: 'Despachos', cargaKg: 'Carga (kg)', motivo: 'Motivo', accion: 'Acción', riesgo: 'Riesgo', ocupacion: 'Ocupación (%)',
        comentario: 'Comentario', detalle: 'Detalle', publico: 'Público', horaSugerida: 'Hora sugerida', ideaVisual: 'Idea visual',
        nombre: 'Nombre', valor: 'Valor', descripcion: 'Descripción', nivel: 'Nivel', saldo: 'Saldo', cuentas: 'Cuentas',
        cantidad: 'Cantidad', precioUnitario: 'Precio unitario', identificacion: 'Identificación', cliente: 'Cliente',
        empresa: 'Empresa', producto: 'Producto', sku: 'SKU', red: 'Red', camion: 'Camión', conductor: 'Conductor',
        despachoId: 'Despacho', cuentaId: 'Cuenta', citaId: 'Cita',
      } as Record<string, string>,
    },
    run: 'Ejecutar',
    running: 'Ejecutando…',
    badJson: 'La entrada no es un JSON válido. Revise comillas y llaves.',
    failed: 'El agente no pudo ejecutarse.',
    done: 'Listo.',
    results: { ok: 'Listo', revisar: 'Para revisar', error: 'Con error' },
    more: 'Ver catálogo y precios',
    runsTitle: 'Bitácora de ejecuciones',
    runsLead: 'Lo que hicieron los agentes de su empresa, con fecha y resultado.',
    noRuns: 'Todavía no hay ejecuciones.',
  },
  roles: { owner: 'Dueño', admin: 'Administrador', agent: 'Agente', viewer: 'Solo lectura' },
  status: { trial: 'En prueba', active: 'Activa', suspended: 'Suspendida', cancelled: 'Cancelada' },
  home: {
    greeting: (name: string) => `Hola, ${name.split(' ')[0]}`,
    lead: 'Aquí ve en un vistazo cómo está su negocio en BVA.',
    company: 'Su empresa',
    since: (date: string) => `Cliente desde el ${date}`,
    modules: 'Módulos activos',
    noModules: 'Aún no tiene módulos activos. Su página funciona igual; puede sumar módulos cuando quiera.',
    shortcuts: 'Accesos rápidos',
    seeRequests: 'Ver solicitudes de clientes',
    seeSite: 'Ver mi página pública',
    addModules: 'Sumar módulos o agentes',
    support: 'Escribir a soporte',
    myData: 'Mis datos y privacidad',
    help: '¿Dudas? Le respondemos por WhatsApp en horario laboral.',
    ticket: 'Abrir un ticket de soporte',
    onboarding: {
      title: 'Primeros pasos',
      lead: 'Deje su cuenta lista en unos minutos. Cada paso se marca solo cuando lo completa o lo abre.',
      progress: (done: number, total: number) => `${done} de ${total} listos`,
      hide: 'Ocultar',
      open: 'Abrir',
      doneLabel: 'Listo',
      steps: {
        marca: { title: 'Ponga su logo y sus colores', hint: 'Así su página y sus correos se ven como su negocio.' },
        modulos: { title: 'Revise sus módulos', hint: 'Vea qué tiene activo y qué más puede sumar.' },
        equipo: { title: 'Invite a su equipo', hint: 'Cada persona entra con su propia cuenta y su rol.' },
        perfil: { title: 'Complete su perfil', hint: 'Revise su nombre, su correo y su contraseña.' },
        sitio: { title: 'Mire su página publicada', hint: 'Revise cómo la ven sus clientes.' },
      },
    },
  },
  requests: {
    title: 'Solicitudes de sus clientes',
    lead: 'Lo que le escriben desde su página. Son datos personales: úselos solo para responder (Ley 8968).',
    empty: 'Todavía no hay solicitudes. Cuando un cliente le escriba desde su página pública (formulario «¿Le ayudamos?»), aparecerá aquí.',
    cols: { date: 'Fecha', client: 'Cliente', message: 'Mensaje', status: 'Estado', code: 'Código' },
    statuses: { new: 'Nueva', in_progress: 'En proceso', won: 'Ganada', lost: 'Perdida', closed: 'Cerrada' },
    prev: 'Anterior',
    next: 'Siguiente',
    page: (p: number, total: number) => `Página ${p} de ${total}`,
  },
  modules: {
    title: 'Módulos y agentes',
    lead: 'Lo que su página y su panel tienen activo. Para sumar o quitar algo, escríbanos: lo activamos el mismo día.',
    active: 'Activo',
    inactive: 'No activo',
    ask: 'Pedir este módulo',
    agentsTitle: 'Agentes de inteligencia artificial',
    agentsOn: 'Su empresa tiene el módulo de agentes activo. Le ayudamos a elegir y configurar cada agente.',
    agentsOff: 'Sume asistentes que trabajan todos los días por usted. Membresía aparte, por agente o en paquete.',
    agentsCta: 'Ver agentes y precios',
    askMessage: (module: string, company: string) => `Hola BVA, soy de ${company} y quiero activar el módulo: ${module}.`,
  },
  team: {
    title: 'Su equipo',
    lead: 'Personas que pueden entrar al panel de su empresa. Cada rol ve solo lo que necesita.',
    cols: { name: 'Nombre', email: 'Correo', role: 'Rol', status: 'Estado', last: 'Último ingreso' },
    never: 'Nunca',
    userStatus: { active: 'Activo', invited: 'Invitado', disabled: 'Desactivado' },
    addTitle: 'Agregar una persona',
    fullName: 'Nombre completo',
    email: 'Correo',
    password: 'Contraseña temporal (12 caracteres o más)',
    role: 'Rol',
    roleHelp: {
      owner: 'Todo, incluso crear otros dueños.',
      admin: 'Todo menos crear dueños.',
      agent: 'Atiende solicitudes y módulos.',
      viewer: 'Solo mira: no ve datos de clientes.',
    },
    submit: 'Agregar',
    sending: 'Agregando…',
    added: (name: string) => `${name} ya puede ingresar con su correo y la contraseña temporal.`,
    required: 'Complete nombre, correo y una contraseña de 12 caracteres o más.',
    failed: 'No se pudo agregar. Revise los datos e inténtelo de nuevo.',
  },
  privacy: {
    title: 'Mis datos y privacidad',
    lead: 'Sus derechos según la Ley 8968: ver, corregir o eliminar sus datos.',
    mine: 'Mis datos',
    download: 'Descargar mis datos',
    downloadHelp: 'Un archivo con lo que BVA guarda de su cuenta.',
    correct: 'Su nombre se cambia en «Mi perfil». Para corregir su correo, escríbanos.',
    docs: 'Documentos legales',
    deleteTitle: 'Dar de baja mi cuenta',
    deleteLead: 'Su cuenta se desactiva y su nombre y correo se borran. Lo que hizo en el panel queda en la bitácora, sin sus datos. Lo revisa BVA y le avisamos.',
    ownerNote: 'Si es el único dueño, la baja de su cuenta implica cerrar la empresa: escríbanos para hacerlo juntos.',
    password: 'Confirme con su contraseña',
    reason: 'Motivo (opcional)',
    confirm: 'Entiendo que mi cuenta se desactivará y mis datos se borrarán.',
    submit: 'Solicitar la baja',
    sending: 'Enviando…',
    sent: 'Recibimos su solicitud de baja. Le avisaremos cuando esté lista.',
    required: 'Escriba su contraseña y marque la casilla para confirmar.',
    failed: 'No se pudo enviar la solicitud.',
    history: 'Mis solicitudes de baja',
    statuses: { pending: 'En revisión', completed: 'Completada', rejected: 'Rechazada' },
  },
  support: {
    title: 'Soporte de BVA',
    lead: 'Escríbanos cualquier problema o duda con su página o su panel. Le respondemos aquí y por correo.',
    newTitle: 'Nuevo ticket',
    subject: 'Asunto',
    category: 'Tema',
    priority: 'Prioridad',
    body: 'Cuéntenos qué pasa',
    bodyHelp: 'Si es un error, diga qué estaba haciendo y qué vio en pantalla.',
    send: 'Enviar ticket',
    sending: 'Enviando…',
    sent: (number: string) => `Recibimos su ticket ${number}. Le avisaremos por correo cuando le respondamos.`,
    required: 'Escriba el asunto (al menos 3 letras) y el mensaje.',
    categories: { technical: 'Problema técnico', billing: 'Cobros y facturas', account: 'Cuenta y accesos', feature: 'Idea o mejora', other: 'Otro tema' },
    priorities: { low: 'Baja', normal: 'Normal', high: 'Alta', urgent: 'Urgente' },
    statuses: { open: 'Esperando a BVA', pending: 'Le respondimos', resolved: 'Resuelto', closed: 'Cerrado' },
    listTitle: 'Sus tickets',
    filter: 'Mostrar',
    all: 'Todos',
    empty: 'Todavía no tiene tickets. Si algo no funciona, escríbanos con el formulario.',
    show: 'Ver conversación',
    hide: 'Ocultar',
    by: (name: string) => `Lo abrió ${name}`,
    you: 'Usted',
    bva: 'Equipo de BVA',
    replyLabel: 'Su respuesta',
    sendReply: 'Responder',
    replied: 'Respuesta enviada. El equipo de BVA ya la puede ver.',
    resolve: 'Ya se resolvió',
    resolved: 'Marcamos el ticket como resuelto. Si vuelve a pasar, responda y lo reabrimos.',
    closedNote: 'Este ticket está cerrado. Si necesita algo más, abra uno nuevo.',
    error: 'No se pudo enviar. Inténtelo de nuevo.',
  },
}

/** Sesión: cierre por inactividad (5 minutos, igual que el servidor). */
export const session = {
  warnTitle: '¿Sigue ahí?',
  warnText: (s: number) =>
    `Por seguridad, su sesión se cerrará en ${s} ${s === 1 ? 'segundo' : 'segundos'} por inactividad.`,
  stay: 'Seguir conectado',
  leave: 'Cerrar sesión',
  expired: 'Su sesión se cerró por inactividad. Ingrese de nuevo para continuar.',
}

export const cta = {
  trackQuestion: '¿Ya nos envió una solicitud?',
  track: 'Consulte su estado aquí',
  title: '¿Listo para dejar de hacerlo a mano?',
  lead: 'Cuéntenos qué tarea le quita más tiempo y le decimos cómo automatizarla.',
  button: 'Hablemos',
}

export const footer = {
  privacy: 'Política de privacidad',
  lead: 'Páginas web, automatización e inteligencia artificial para pymes de Costa Rica.',
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  facebookLabel: 'BVA en Facebook (se abre en otra pestaña)',
  contactNav: 'Contacto directo',
}

export const pages = {
  home: {
    title: null,
    description:
      'Diseño de páginas web, automatización y agentes de inteligencia artificial para pymes de Costa Rica. Pago mensual en colones, SINPE Móvil y respuesta en 1 día hábil.',
  },
  services: {
    title: 'Páginas web, automatización e IA para pymes',
    description:
      'Servicios para pymes de Costa Rica: páginas web listas o con módulos, automatización de tareas, asistentes con inteligencia artificial y CRM a la medida.',
    heroTitle: 'Servicios que trabajan por usted',
    heroLead:
      'Una página blanca lista para personalizar, una página modular con su panel o una solución hecha desde cero para su idea.',
  },
  platform: {
    title: 'CRM sencillo para pymes en Costa Rica',
    description:
      'Plataforma BVA: un CRM sencillo para pymes de Costa Rica con clientes, ventas, citas, inventario y reportes en un solo panel.',
  },
  login: {
    title: 'Iniciar sesión',
    description: 'Acceso de clientes y administradores de BVA Business Solutions.',
  },
  contact: {
    title: 'Contacto: cotice su página web o automatización',
    description:
      'Cotice su página web, automatización o agente de IA en Costa Rica. Cuéntenos qué necesita y le respondemos en 1 día hábil con una propuesta clara.',
  },
  privacy: {
    title: 'Política de privacidad',
    description:
      'Cómo BVA Business Solutions trata sus datos personales según la Ley 8968 de Costa Rica, y cómo ejercer sus derechos.',
  },
  terms: {
    title: 'Términos y condiciones',
    description:
      'Condiciones para contratar la página blanca, la página modular y la plataforma de BVA Business Solutions.',
  },
  cookies: {
    title: 'Política de cookies',
    description: 'Qué guarda este sitio en su navegador, para qué y cómo borrarlo.',
  },
  agents: {
    title: 'Agentes de IA y chatbots de WhatsApp para pymes',
    description:
      'Agentes de IA para pymes de Costa Rica: atención por WhatsApp, citas, cobros, inventario, reservas y reportes. Membresía mensual por agente o en paquetes por sector.',
  },
  agentLiveDemo: {
    title: 'Pruebe los agentes de IA en vivo',
    description:
      'Vea trabajar a los agentes de IA de BVA con datos de una empresa de ejemplo: atención por WhatsApp, facturas, cierre contable, rutas de reparto, ocupación y más. La IA responde en vivo.',
  },
  gallery: {
    title: 'Ejemplos de páginas web para negocios',
    description:
      'Vea en vivo páginas blancas y modulares para cafeterías, salones, clínicas, talleres, turismo y profesionales, y empiece desde la que más le guste.',
  },
  customIdea: {
    title: 'Software y aplicaciones a la medida',
    description:
      'Desarrollo de software, aplicaciones y automatizaciones a la medida en Costa Rica. Cuéntenos en cinco pasos qué quiere resolver: un sistema, una aplicación, una automatización o un asistente con IA. Le enviamos una propuesta sin compromiso.',
  },
  tracking: {
    title: 'Seguimiento de su solicitud',
    description: 'Consulte en qué va su solicitud con el código que le dimos al enviarla.',
  },
  blankPreview: {
    title: 'Página web para su negocio: pruebe la vista previa',
    description:
      'Arme en dos minutos la vista previa de la página web de su negocio: elija su negocio, su marca, sus colores y sus productos.',
  },
  modularPlan: {
    title: 'Página web con citas, inventario y facturación',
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

/* ------------------------------------------------------------------ Estructura del sitio y SEO */

/** Textos de SEO que no son de una página en particular. */
export const seo = {
  /** Título de la portada: marca + lo que se busca en Google (menos de ~65 caracteres). */
  homeTitle: 'BVA Business Solutions · Páginas web e IA para pymes en Costa Rica',
  defaultDescription:
    'Diseño de páginas web, automatización y agentes de inteligencia artificial para pymes de Costa Rica. Pago mensual en colones, SINPE Móvil y respuesta en 1 día hábil.',
}

/** Encabezado, menú, pie de página y botón de WhatsApp. */
export const layout = {
  skipToContent: 'Saltar al contenido',
  mainNav: 'Principal',
  login: 'Iniciar sesión',
  goPanel: 'Ir al panel',
  contact: 'Contáctenos',
  openMenu: 'Abrir menú',
  closeMenu: 'Cerrar menú',
  siteNav: 'Enlaces del sitio',
  legalNav: 'Documentos legales',
  email: 'Correo',
  whatsapp: 'WhatsApp',
  whatsappLink: (number: string) => `WhatsApp ${number}`,
  whatsappButton: 'Escríbanos por WhatsApp (se abre en otra pestaña)',
  loadingSection: 'Cargando esta sección…',
  loading: 'Cargando',
}

/** Pantalla que reemplaza a una página cuando falla (ErrorBoundary). */
export const errorScreen = {
  chunkTitle: 'Hay una versión nueva del sitio',
  chunkText: 'Recargue la página para descargarla.',
  title: 'Esta pantalla tuvo un problema',
  text: 'Intente de nuevo; si sigue pasando, escríbanos y lo revisamos.',
  reload: 'Recargar',
  retry: 'Intentar de nuevo',
  home: 'Ir al inicio',
}

/** Llamada agendada (VITE_BOOKING_URL). Si no hay enlace configurado, no se muestra. */
export const booking = {
  cta: 'Agendar una llamada',
  text: '¿Prefiere conversarlo? Elija el día y la hora y hablamos.',
}

/* ------------------------------------------------------------------ Portada: precios, confianza y preguntas */

/** Precios claros y comparación de los tres caminos. Los montos salen de config/pricing.ts. */
export const planCompare = {
  eyebrow: 'Precios claros',
  title: 'Cuánto cuesta, sin letra pequeña',
  lead: `Mensualidad en colones, sin permanencia en el plan mensual y con ${TRIAL_DAYS} días de prueba gratis desde que publicamos su página.`,
  from: (price: string) => `Desde ${price} al mes`,
  quote: 'Propuesta a la medida, sin compromiso',
  capHint: (cap: string) => `La página modular nunca pasa de ${cap} al mes.`,
  note: 'Precios en colones, IVA incluido.',
  tableCaption: 'Comparación de página blanca, página modular y solución a la medida',
  feature: 'Qué incluye',
  price: 'Mensualidad',
  columns: { blanca: 'Página blanca', modular: 'Página modular', medida: 'A la medida' },
  rows: [
    { label: 'Su página con su marca', blanca: 'Sí', modular: 'Sí', medida: 'Sí' },
    { label: 'Panel de administración', blanca: 'Sí, para editar su página', modular: 'Sí, para editar y manejar su negocio', medida: 'Según su proyecto' },
    { label: 'Cómo se paga', blanca: 'Mensualidad fija según el plan', modular: 'Según los módulos, con tope mensual', medida: 'Según la propuesta' },
    { label: 'Citas, ventas, inventario o clientes', blanca: 'No', modular: 'Los módulos que active', medida: 'Lo que su proceso necesite' },
    { label: 'Agentes de IA', blanca: 'Membresía aparte', modular: 'Como módulo o membresía', medida: 'Según su proyecto' },
    { label: 'Prueba gratis', blanca: `${TRIAL_DAYS} días`, modular: `${TRIAL_DAYS} días`, medida: 'Según la propuesta' },
    { label: 'Ideal para', blanca: 'Mostrar lo que vende y recibir clientes', modular: 'Negocios con citas, reservas o ventas', medida: 'Procesos propios o ideas nuevas' },
  ],
  ctas: { blanca: 'Armar mi página blanca', modular: 'Armar mi plan', medida: 'Contar mi idea' },
}

/** Financiamiento: pago en cuotas según el proyecto y propuestas ajustadas al presupuesto. */
export const financing = {
  title: 'Financiamiento y pago por meses',
  text: 'Según el tipo de proyecto, podemos dividir el pago en cuotas mensuales. Nuestros precios son cómodos y nos adaptamos a su presupuesto: cuéntenos cuánto quiere invertir y le armamos una propuesta a la medida.',
  cta: 'Hablemos de su presupuesto',
}

/** Señales de confianza: quiénes somos, cómo se paga y la prueba gratis. */
export const trust = {
  eyebrow: 'Quiénes somos',
  title: 'Un equipo costarricense, cerca de usted',
  lead: 'BVA Business Solutions ayuda a pymes y empresarios de Costa Rica con páginas web, automatización e inteligencia artificial. Le acompañamos en español antes y después de publicar.',
  legalId: (company: string, id: string) => `${company} · cédula ${id}`,
  trial: {
    title: `${TRIAL_DAYS} días de prueba gratis`,
    text: 'Desde que publicamos su página. Si cancela dentro de la prueba, no paga ese primer período.',
    cta: 'Empezar mi prueba',
  },
  payments: {
    title: 'Formas de pago',
    items: ['SINPE Móvil', 'Transferencia bancaria', 'Financiamiento por meses según el proyecto'],
    note: 'Emitimos factura electrónica. Solo pagos a la cuenta a nombre de BVA que aparece en su factura.',
  },
  promises: {
    title: 'Sin sorpresas',
    items: ['Sin permanencia en el plan mensual', 'Propuesta escrita antes de cobrar', 'Puede pedir una copia de sus datos'],
  },
}

/** Casos de éxito reales (config/successStories.ts). Si la lista está vacía, la sección no se muestra. */
export const stories = {
  eyebrow: 'Casos de éxito',
  title: 'Negocios que ya trabajan en automático',
  result: 'Resultado',
  review: 'Ver la reseña',
}

/** Preguntas frecuentes de la portada. También se publican como datos estructurados (FAQPage). */
export const faq = {
  eyebrow: 'Preguntas frecuentes',
  title: 'Lo que más nos preguntan',
  more: '¿Tiene otra pregunta?',
  moreCta: 'Escríbanos',
  items: [
    {
      q: '¿En cuánto tiempo está lista mi página?',
      a: `Le respondemos en ${RESPONSE_TIME}, sea cual sea el servicio que pida. Una página blanca queda lista en pocos días desde que tenemos sus textos y fotos. En una página modular o una solución a la medida, el plazo va por escrito en la propuesta, antes de que pague.`,
    },
    {
      q: '¿Cómo puedo pagar?',
      a: 'Con SINPE Móvil o con transferencia bancaria a la cuenta de BVA que aparece en su factura. Envíenos el comprobante y le confirmamos el pago. Puede pagar mes a mes o por año adelantado, con 2 meses gratis. No recibimos tarjetas ni efectivo.',
    },
    {
      q: '¿Ofrecen financiamiento o pago en cuotas?',
      a: 'Sí. Según el tipo de proyecto, podemos dividir el pago en cuotas mensuales, sobre todo en las soluciones a la medida. Nuestros precios son cómodos y nos adaptamos a su presupuesto: escríbanos, cuéntenos cuánto quiere invertir y le proponemos la mejor forma de hacerlo.',
    },
    {
      q: '¿Hay permanencia o plazo mínimo?',
      a: 'El plan mensual no tiene permanencia. El plan anual se mantiene activo hasta que termina el año pagado y puede cancelar su renovación cuando quiera.',
    },
    {
      q: '¿Cómo cancelo?',
      a: `Escríbanos y lo cancelamos: el cambio rige desde el siguiente período. Si cancela dentro de los ${TRIAL_DAYS} días de prueba, no se le cobra ese primer período. Tiene ${LEGAL.exportWindowDays} días para pedir una copia de sus datos.`,
    },
    {
      q: '¿Puedo usar mi propio dominio y correo?',
      a: 'Sí. Puede usar un dominio que ya tenga o una dirección sunegocio.bva.cr. Con el pago anual, el dominio .com va gratis el primer año, y si lo registramos a su nombre es suyo. Si necesita correo con su dominio, díganoslo y lo incluimos en la propuesta.',
    },
    {
      q: '¿Emiten factura electrónica?',
      a: 'Sí, conforme a la normativa del Ministerio de Hacienda. Los precios de las páginas ya incluyen el IVA.',
    },
  ],
}

/** Calculadora de tiempo recuperado (en /servicios/agentes). */
export const savings = {
  title: '¿Cuánto tiempo le devolvería la automatización?',
  lead: 'Una estimación rápida con sus números. No guardamos ni enviamos nada.',
  hours: 'Horas por semana en tareas repetitivas',
  hoursHelp: 'Responder las mismas preguntas, confirmar citas, cobrar, pasar datos a mano…',
  rate: 'Lo que le cuesta una hora de trabajo (₡)',
  rateHelp: 'Su costo por hora o el de la persona que hace esas tareas.',
  share: 'Parte que se podría automatizar',
  shareOptions: [
    { value: 0.3, label: 'Poca (30 %)' },
    { value: 0.5, label: 'La mitad (50 %)' },
    { value: 0.7, label: 'La mayoría (70 %)' },
  ],
  resultLabel: 'Podría recuperar cada mes',
  resultHours: (hours: string) => `${hours} horas`,
  resultMoney: (amount: string) => `Equivale a ${amount} en tiempo de trabajo.`,
  disclaimer: 'Es una estimación: el resultado real depende de sus procesos. Se lo confirmamos en la propuesta.',
  cta: 'Quiero recuperar ese tiempo',
}

/** Aviso de qué pasa después de escribir, en /contacto. */
export const afterContact = {
  title: '¿Qué pasa después?',
  response: `Le respondemos en ${RESPONSE_TIME}.`,
  steps: [
    'Leemos su mensaje y, si hace falta, le hacemos un par de preguntas.',
    'Le enviamos por escrito qué haríamos, en cuánto tiempo y cuánto cuesta.',
    'Usted decide. Escribirnos no le cobra ni le compromete a nada.',
  ],
  whatsappCta: 'Escribir por WhatsApp ahora',
}

/* ------------------------------------------------------------------ Documentos legales */

/** Una sección de un documento legal: párrafos y, si hace falta, una lista. */
export type LegalSection = {
  id: string
  title: string
  paragraphs: readonly string[]
  list?: readonly string[]
}

/** Documento legal: un resumen en palabras simples y el texto completo por secciones. */
export type LegalDoc = {
  eyebrow: string
  summaryTitle: string
  summary: readonly string[]
  sections: readonly LegalSection[]
}

const owner = `${LEGAL.brand} (${LEGAL.company}, cédula ${LEGAL.idNumber}, con domicilio en ${LEGAL.address})`

/** Decoración de temporada de las páginas públicas (web de BVA y páginas de las empresas). */
export const decor = {
  legend: 'Decoración de temporada',
  modes: {
    off: 'Sin decoración',
    auto: 'Según el calendario',
    patrias: 'Fiestas patrias',
    navidad: 'Navidad',
    anio_nuevo: 'Año nuevo',
    san_valentin: 'San Valentín',
    dia_padre: 'Día del Padre',
    guanacaste: 'Anexión de Guanacaste',
    dia_madre: 'Día de la Madre',
    halloween: 'Halloween',
    black_friday: 'Black Friday',
  },
  hints: {
    off: 'La página se ve como siempre.',
    auto: 'Se pone sola en cada festividad y se quita al terminar.',
    patrias: 'La bandera y banderines azules, blancos y rojos. Del 1 al 15 de septiembre.',
    navidad: 'Luces que titilan y copos de nieve. Del 1 al 26 de diciembre.',
    anio_nuevo: 'Estrellas doradas en escarcha, con destellos y confeti. Del 27 de diciembre al 6 de enero.',
    san_valentin: 'Corazones. Del 7 al 14 de febrero.',
    dia_padre: 'Corbatas. La semana del tercer domingo de junio.',
    guanacaste: 'La bandera de Guanacaste y hojas de su árbol. Del 18 al 25 de julio.',
    dia_madre: 'Rosas, margaritas y flores. Del 8 al 15 de agosto.',
    halloween: 'Calabazas y murciélagos. Del 24 al 31 de octubre.',
    black_friday: 'Etiquetas de oferta. De la semana de Black Friday al Cyber Monday.',
  },
  previewTitle: 'Así se vería hoy',
  previewNone: 'Hoy no se ve ninguna decoración (fuera de fecha o apagada).',
  note: 'Es solo adorno: no tapa botones ni textos, se adapta al celular y se queda quieta si la persona pidió menos movimiento.',
  /** Sección del panel de BVA. */
  admin: {
    title: 'Decoración del sitio de BVA',
    lead: 'Festividades en la web de BVA (solo las páginas públicas, nunca los paneles). Cada empresa elige la suya desde su panel, en «Marca».',
    ownerOnly: 'Solo una persona dueña del equipo de BVA puede cambiar la decoración.',
    save: 'Guardar decoración',
    saved: 'Decoración guardada.',
  },
}

export const legal = {
  updatedAt: `Vigente desde el ${LEGAL.updatedAt}`,
  publishedLead: (version: string, date: string) => `Versión ${version}, vigente desde el ${date}`,
  reviewNotice:
    'Antes de publicar el sitio, complete los datos entre corchetes en src/config/legal.ts y pida a un abogado que revise estos documentos.',
  navLabel: 'Documentos legales',
  contents: 'En esta página',
  questions: `¿Dudas sobre estos documentos? Escríbanos a ${LEGAL.privacyEmail}.`,
  backHome: 'Volver al inicio',

  terms: {
    eyebrow: 'Legal',
    summaryTitle: 'En pocas palabras',
    summary: [
      'Armar una vista previa o un plan en este sitio es gratis y no lo compromete a nada.',
      'Solo hay contrato cuando usted acepta por escrito la propuesta que le enviamos y paga el primer período.',
      'El plan mensual no tiene permanencia: puede cancelarlo cuando quiera y deja de pagar desde el mes siguiente.',
      'Si contrató a distancia, tiene 8 días hábiles para arrepentirse (Ley 7472).',
      'Su contenido y los datos de sus clientes son suyos. Nosotros solo los tratamos para darle el servicio.',
      'Se paga por SINPE Móvil o transferencia bancaria, solo a la cuenta de BVA que aparece en su factura.',
      'Todo cambio fuera de lo acordado se lo cotizamos por escrito antes de hacerlo: nunca hay cobros sorpresa.',
      `Le respondemos cualquier solicitud en ${RESPONSE_TIME}.`,
    ],
    sections: [
      {
        id: 'quienes',
        title: '1. Quiénes somos y qué acepta',
        paragraphs: [
          `Este sitio y sus servicios los ofrece ${owner}, en adelante «BVA».`,
          'Estos términos regulan el uso del sitio y la contratación de nuestros servicios. Al marcar la casilla «Acepto los términos» al solicitar un servicio, usted declara que los leyó y los acepta. Si contrata en nombre de una empresa, declara que tiene facultades para hacerlo.',
        ],
      },
      {
        id: 'servicios',
        title: '2. Qué servicios ofrecemos',
        paragraphs: ['BVA ofrece, en modalidad de suscripción:'],
        list: [
          'Página blanca: un sitio listo para usar a partir de una plantilla, con panel de administración, que se personaliza con su marca, colores, textos, productos o servicios y datos de contacto.',
          'Página modular: un sitio con panel de administración y los módulos que usted elija (por ejemplo citas, reservas, inventario, facturación, CRM, campañas o agentes de inteligencia artificial).',
          'Automatización, asistentes con inteligencia artificial y la plataforma de gestión (CRM) para pymes.',
        ],
      },
      {
        id: 'vistas-previas',
        title: '3. Vistas previas, simulaciones y precios mostrados',
        paragraphs: [
          'Los asistentes «Pruebe su página blanca» y «Arme su página modular» son demostraciones. Lo que arma en ellos se guarda solo en su navegador, la «publicación» es simulada y no se crea ningún sitio real ni se hace ningún cobro.',
          'Los precios de las páginas están en colones costarricenses e incluyen el IVA. Son una estimación para el plan que armó: el precio final es el que aparece en la propuesta escrita que le enviamos, que respeta el precio mostrado salvo que usted pida cambios.',
        ],
      },
      {
        id: 'contratacion',
        title: '4. Cómo se contrata',
        paragraphs: ['La contratación sigue estos pasos, que puede consultar en todo momento en la página de seguimiento:'],
        list: [
          'Usted envía su solicitud desde el sitio y recibe un código de seguimiento.',
          'Le contactamos para confirmar lo que necesita y le enviamos una propuesta escrita con el detalle, el precio y los plazos.',
          'El contrato queda formado cuando usted acepta la propuesta por escrito (correo o WhatsApp) y paga el primer período.',
          'Armamos su página, la revisa con nosotros y, con su visto bueno, la publicamos.',
        ],
      },
      {
        id: 'pagos',
        title: '5. Precios, pagos, prueba gratis y facturación',
        paragraphs: [
          'Puede pagar mes a mes o por año adelantado. El pago anual tiene el descuento y los beneficios que se indican al armar el plan.',
          `Todo plan nuevo tiene ${TRIAL_DAYS} días de prueba gratis desde la publicación. Si cancela dentro de la prueba, no se le cobra el primer período, o se le devuelve completo si ya lo pagó.`,
          'Emitimos factura electrónica conforme a la normativa del Ministerio de Hacienda. Los precios pueden cambiar para períodos futuros con aviso de al menos 30 días; el período ya pagado se respeta.',
          'Formas de pago: SINPE Móvil o transferencia bancaria, únicamente a la cuenta a nombre de BVA que aparece en su factura o en su panel. No recibimos tarjetas ni efectivo. Envíenos el comprobante con el número de factura o su código de seguimiento; el pago cuenta desde que lo confirmamos, y le avisamos por correo.',
          'Por su seguridad: BVA nunca le pedirá que pague a una cuenta personal ni a un número distinto del de su factura, ni le pedirá su contraseña. Si recibe una solicitud así, no pague y escríbanos.',
        ],
      },
      {
        id: 'cancelacion',
        title: '6. Renovación, cambios de plan y cancelación',
        paragraphs: [
          'La suscripción se renueva al final de cada período (mes o año) si usted no la cancela antes. Le avisaremos por correo antes de renovar un plan anual.',
          'Plan mensual: no tiene permanencia. Puede cancelarlo o apagar módulos en cualquier momento; el cambio rige desde el siguiente período y no se cobra más.',
          'Plan anual: puede cancelar la renovación en cualquier momento. El año en curso ya pagado se mantiene activo hasta que termina.',
          `Al terminar el servicio, por ${LEGAL.exportWindowDays} días naturales podrá pedirnos una copia de su contenido y de los datos de su negocio. Después los eliminamos, salvo lo que la ley nos obligue a conservar.`,
        ],
      },
      {
        id: 'retracto',
        title: '7. Derecho de retracto',
        paragraphs: [
          'Si es consumidor y contrató a distancia (por internet, correo o teléfono), puede retractarse sin dar motivos dentro de los 8 días hábiles siguientes a la contratación, conforme al artículo 61 de la Ley 7472 de Promoción de la Competencia y Defensa Efectiva del Consumidor y su reglamento. Le devolvemos lo pagado sin retenciones.',
          `Para retractarse, escriba a ${LEGAL.privacyEmail} con su código de seguimiento.`,
        ],
      },
      {
        id: 'cliente',
        title: '8. Lo que usted se compromete a hacer',
        paragraphs: ['Al usar nuestros servicios, usted se compromete a:'],
        list: [
          'Dar datos verdaderos y mantener al día sus datos de contacto y facturación.',
          'Publicar solo contenido lícito y sobre el que tenga derechos: logos, fotos, textos, marcas y precios.',
          'No usar el sitio, el panel ni los agentes para enviar mensajes masivos no solicitados (spam), engañar a terceros, ni para actividades ilegales.',
          'Cuidar sus contraseñas, no compartir su cuenta y avisarnos si sospecha un acceso no autorizado.',
          'Informar a sus propios clientes cómo trata sus datos y obtener su consentimiento cuando la ley lo pida (vea la sección 10).',
        ],
      },
      {
        id: 'propiedad',
        title: '9. Propiedad intelectual',
        paragraphs: [
          'Su contenido (logo, fotos, textos, productos) y los datos de su negocio son suyos. Nos da permiso para usarlos solo para prestarle el servicio.',
          'La plataforma, las plantillas, el diseño base y el código son de BVA. Mientras su suscripción esté vigente, tiene una licencia de uso, no exclusiva e intransferible.',
          'Si registramos un dominio a su nombre, el dominio es suyo y se lo traspasamos si termina el servicio.',
        ],
      },
      {
        id: 'encargo',
        title: '10. Datos de sus clientes: BVA como encargado',
        paragraphs: [
          'Con la página modular y la plataforma, usted guarda datos de sus propios clientes (reservas, pedidos, contactos, citas). Frente a ellos, usted es el responsable de la base de datos y BVA es el encargado que los trata por su cuenta, según la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales.',
          'Como encargado, BVA se compromete a:',
        ],
        list: [
          'Tratar esos datos solo para prestarle el servicio y según sus instrucciones; nunca para fines propios ni para venderlos.',
          'Mantenerlos separados de los de otros clientes, con contraseñas cifradas, sesiones que expiran y bitácora de cambios.',
          'Guardar confidencialidad y exigir lo mismo a su personal y proveedores.',
          'Avisarle sin demora si ocurre un incidente de seguridad que afecte esos datos.',
          'Ayudarle a responder las solicitudes de acceso, rectificación o supresión de sus clientes.',
          `Devolverle o borrar los datos al terminar el servicio, dentro de los ${LEGAL.exportWindowDays} días indicados en la sección 6.`,
        ],
      },
      {
        id: 'ia',
        title: '11. Inteligencia artificial, automatización y WhatsApp',
        paragraphs: [
          'Los agentes de inteligencia artificial y las automatizaciones responden de forma automática y pueden equivocarse. Usted define qué pueden hacer y debe revisar lo importante (precios, citas, pagos). Los agentes no toman decisiones con efectos legales sobre personas sin que intervenga alguien de su negocio.',
          'Las conversaciones por WhatsApp dependen también de las condiciones de Meta. Si Meta limita o bloquea un número por el uso que se le da, BVA le ayuda a resolverlo, pero no controla esa decisión.',
        ],
      },
      {
        id: 'disponibilidad',
        title: '12. Disponibilidad, soporte y respaldos',
        paragraphs: [
          'Hacemos lo razonable para que su sitio esté siempre disponible, con respaldos diarios y certificado de seguridad. Puede haber pausas breves por mantenimiento, que avisaremos con anticipación cuando sea posible.',
          'El soporte es por WhatsApp y correo en horario laboral de Costa Rica.',
        ],
      },
      {
        id: 'responsabilidad',
        title: '13. Responsabilidad',
        paragraphs: [
          'BVA responde por prestar el servicio con la diligencia debida. No responde por el contenido que usted publica, por fallas de servicios de terceros que no controla (proveedor de internet, Meta, pasarelas de pago) ni por usos contrarios a estos términos.',
          'Nada en estos términos limita los derechos que la ley le reconoce como consumidor.',
        ],
      },
      {
        id: 'suspension',
        title: '14. Suspensión del servicio',
        paragraphs: [
          'Le avisamos por correo antes de que venza cada período. Si el pago no llega, tiene 5 días naturales de gracia en los que su página y su panel siguen funcionando con normalidad.',
          'Pasados esos 5 días, la página y el panel se pausan hasta que se confirme el pago. Sus datos no se borran: al pagar, todo vuelve a quedar como estaba.',
          'También podemos suspender el servicio de inmediato si se usa para actividades ilegales o que pongan en riesgo a otras personas o a la plataforma. Le avisaremos y le daremos la oportunidad de corregirlo cuando sea posible.',
        ],
      },
      {
        id: 'alcance',
        title: '15. Qué incluye su proyecto, cambios y revisiones',
        paragraphs: [
          'Lo que incluye su servicio es lo que dice la propuesta escrita que usted aceptó (páginas, módulos, textos, integraciones y plazos). Lo que no está ahí no está incluido.',
          'Cada proyecto incluye dos rondas de revisión del diseño antes de publicar. Cuando usted aprueba el diseño, lo publicamos; los cambios posteriores los puede hacer usted desde su panel o pedírnoslos por ticket.',
          'Si pide algo fuera de la propuesta (una sección nueva, otra integración, más idiomas), le enviamos primero el precio y el plazo por escrito. No hacemos ni cobramos nada adicional sin su aprobación.',
        ],
      },
      {
        id: 'plazos',
        title: '16. Plazos y lo que necesitamos de usted',
        paragraphs: [
          `Respondemos toda solicitud, sea del servicio que sea, en ${RESPONSE_TIME}. Los tickets de soporte se atienden en el mismo plazo, en horario laboral de Costa Rica.`,
          'Los plazos de entrega empiezan a contar cuando recibimos sus textos, fotos y logo, y el primer pago. Si algo falta, le decimos exactamente qué y el plazo se corre los días que tarde en llegar.',
          'Si un proyecto queda 30 días sin que nos envíe lo pendiente, lo pausamos y se lo avisamos. Puede retomarlo cuando quiera, con un plazo nuevo.',
        ],
      },
      {
        id: 'reembolsos',
        title: '17. Devoluciones',
        paragraphs: [
          `Si cancela dentro de los ${TRIAL_DAYS} días de prueba o dentro del plazo de retracto (sección 7), le devolvemos todo lo pagado.`,
          'Después, el período en curso no se devuelve, pero tampoco se le cobra el siguiente. En un plan anual, si cancela, el año pagado sigue activo hasta terminar.',
          'Si el servicio queda sin funcionar por una falla nuestra más de 72 horas seguidas, le descontamos esos días del siguiente cobro o se los devolvemos, como usted prefiera.',
          'Las devoluciones se hacen por el mismo medio del pago (SINPE Móvil o transferencia) en un máximo de 10 días hábiles.',
        ],
      },
      {
        id: 'resultados',
        title: '18. Lo que prometemos y lo que no',
        paragraphs: [
          'Prometemos entregar lo que dice la propuesta, en el plazo acordado, y mantenerlo funcionando con respaldos y soporte.',
          'No podemos garantizar resultados que dependen de factores fuera de nuestro control, como un número de ventas o de clientes, ni la posición de su página en Google o en las redes sociales.',
        ],
      },
      {
        id: 'canales',
        title: '19. Canales oficiales y acuerdos por escrito',
        paragraphs: [
          `Los únicos canales oficiales de BVA son el correo ${LEGAL.privacyEmail}, el WhatsApp que aparece en este sitio y los tickets de su panel. Lo que se acuerde por otro medio debe confirmarse por escrito en uno de ellos.`,
          'Los cambios de precio, de alcance o de plazo solo valen si quedan por escrito (correo o ticket). Así usted y nosotros tenemos siempre claro lo acordado.',
        ],
      },
      {
        id: 'terceros',
        title: '20. Costos de terceros',
        paragraphs: [
          'Algunos servicios los cobra otra empresa y no están en su mensualidad, salvo que la propuesta diga lo contrario: el dominio (.com, .cr), la publicidad pagada en redes o en Google y los cargos de Meta por mensajes de WhatsApp Business.',
          'Antes de contratar algo así a su nombre, le decimos el costo aproximado y quién lo cobra.',
        ],
      },
      {
        id: 'cambios',
        title: '21. Cambios a estos términos',
        paragraphs: [
          'Si cambiamos estos términos, publicaremos la nueva versión aquí y se la avisaremos por correo al menos 30 días antes si afecta a su contrato. Si no está de acuerdo, puede cancelar sin penalidad antes de que rija el cambio.',
        ],
      },
      {
        id: 'ley',
        title: '22. Ley aplicable y reclamos',
        paragraphs: [
          'Estos términos se rigen por las leyes de la República de Costa Rica.',
          `Si tiene un reclamo, escríbanos primero a ${LEGAL.privacyEmail}: le respondemos en un máximo de 5 días hábiles. También puede acudir a la Comisión Nacional del Consumidor (MEIC) o, en temas de datos personales, a la Agencia de Protección de Datos de los Habitantes (PRODHAB).`,
        ],
      },
    ],
  } satisfies LegalDoc,

  privacy: {
    eyebrow: 'Legal',
    summaryTitle: 'En pocas palabras',
    summary: [
      'Solo pedimos los datos necesarios para responderle y darle el servicio.',
      'Lo que arma en las vistas previas (textos, logo, fotos) se queda en su navegador: no nos llega hasta que usted envía una solicitud.',
      'No vendemos sus datos ni los usamos para publicidad.',
      'Puede pedir ver, corregir o borrar sus datos cuando quiera.',
    ],
    sections: [
      {
        id: 'responsable',
        title: '1. Quién es responsable de sus datos',
        paragraphs: [
          `El responsable de la base de datos es ${owner}. Para cualquier tema de datos personales, escriba a ${LEGAL.privacyEmail}.`,
          'Esta política se basa en la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales y su reglamento.',
        ],
      },
      {
        id: 'datos',
        title: '2. Qué datos tratamos',
        paragraphs: ['Según cómo use el sitio:'],
        list: [
          'Si envía una solicitud o contrata: nombre, correo, WhatsApp (opcional), tipo de negocio, su mensaje y el resumen del plan o página que armó.',
          'Si usa las vistas previas: nada. Lo que escribe y las imágenes que sube se quedan en su navegador y no se envían a BVA.',
          'Si tiene una cuenta en el panel: nombre, correo, rol, contraseña (guardada cifrada, nunca en texto), y registros de ingreso con fecha, dirección IP y navegador.',
          'Si es cliente de un negocio que usa BVA: los datos que ese negocio registra sobre usted. En ese caso el responsable es el negocio y BVA solo es encargado (vea la sección 9).',
        ],
      },
      {
        id: 'finalidades',
        title: '3. Para qué los usamos',
        paragraphs: [],
        list: [
          'Responder su solicitud, enviarle una propuesta y darle seguimiento.',
          'Prestar, facturar y dar soporte al servicio contratado.',
          'Proteger las cuentas: detectar ingresos sospechosos, bloquear ataques y llevar una bitácora de cambios.',
          'Cumplir obligaciones legales, como las tributarias.',
        ],
      },
      {
        id: 'base',
        title: '4. Con qué autorización',
        paragraphs: [
          'Con su consentimiento expreso, que nos da al marcar la casilla del formulario. Guardamos qué versión de esta política aceptó y cuándo.',
          'Para ejecutar el contrato, si es cliente, y para cumplir la ley. Puede retirar su consentimiento cuando quiera; eso no afecta lo que hicimos antes.',
        ],
      },
      {
        id: 'terceros',
        title: '5. Con quién se comparten',
        paragraphs: [
          'No vendemos ni alquilamos sus datos. Solo los comparten con nosotros, bajo contrato y confidencialidad, los proveedores que necesitamos para dar el servicio:',
        ],
        list: [
          `Alojamiento del sitio y la base de datos: ${LEGAL.hosting}.`,
          'Automatización (n8n), para avisarnos de su solicitud y organizar el seguimiento.',
          'WhatsApp (Meta), cuando nos escribe o le respondemos por ese medio.',
          'Proveedores de inteligencia artificial (por ejemplo OpenAI, Anthropic o Google), solo si su negocio activa un agente de IA y solo con los datos que ese agente necesita.',
        ],
      },
      {
        id: 'transferencias',
        title: '6. Datos fuera de Costa Rica',
        paragraphs: [
          'Algunos de esos proveedores guardan o procesan datos fuera de Costa Rica. Al aceptar esta política, consiente esa transferencia. Elegimos proveedores con medidas de seguridad equivalentes o superiores a las que exige la ley costarricense.',
        ],
      },
      {
        id: 'plazos',
        title: '7. Cuánto tiempo los guardamos',
        paragraphs: [],
        list: [
          `Solicitudes que no terminaron en contrato: ${LEGAL.requestRetention} desde el último contacto.`,
          `Datos de clientes: mientras dure el servicio y ${LEGAL.exportWindowDays} días más para que pueda pedir una copia.`,
          'Facturas y datos tributarios: el plazo que exige la normativa de Hacienda.',
          'Bitácora de seguridad: el tiempo necesario para investigar incidentes y demostrar el cumplimiento.',
        ],
      },
      {
        id: 'seguridad',
        title: '8. Cómo los protegemos',
        paragraphs: [
          'Contraseñas cifradas con bcrypt, sesión en una cookie protegida que caduca a los 5 minutos sin actividad, bloqueo automático ante intentos repetidos de ingreso, conexión cifrada (HTTPS), separación de datos por empresa y una bitácora que no se puede alterar.',
        ],
      },
      {
        id: 'encargado',
        title: '9. Si un negocio que usa BVA tiene sus datos',
        paragraphs: [
          'Si usted es cliente de un negocio que usa la plataforma de BVA (por ejemplo, reservó una cita en su página), ese negocio es el responsable de sus datos y BVA los trata por su cuenta. Para ejercer sus derechos, diríjase primero a ese negocio; si nos escribe a nosotros, le ayudaremos a hacerle llegar su solicitud.',
        ],
      },
      {
        id: 'derechos',
        title: '10. Sus derechos y cómo ejercerlos',
        paragraphs: [
          'Puede pedir en cualquier momento, sin costo:',
        ],
        list: [
          'Acceso: saber qué datos suyos tenemos y para qué los usamos.',
          'Rectificación: corregir datos inexactos o incompletos.',
          'Supresión: que borremos sus datos cuando ya no sean necesarios o retire su consentimiento.',
          'Revocar su consentimiento y oponerse a un uso concreto.',
          'Si tiene una cuenta en el panel de su empresa, en «Mis datos y privacidad» puede descargar sus datos y pedir la baja de su cuenta; al completarse, su nombre y correo se borran.',
          `Para hacerlo, escriba a ${LEGAL.privacyEmail} desde el correo que nos dio (o con su código de seguimiento). Le respondemos en un máximo de 5 días hábiles. Si no queda satisfecho, puede presentar una denuncia ante la PRODHAB.`,
        ],
      },
      {
        id: 'menores',
        title: '11. Menores de edad',
        paragraphs: [
          'Nuestros servicios son para negocios y personas mayores de 18 años. No recogemos a sabiendas datos de menores.',
        ],
      },
      {
        id: 'cambios-privacidad',
        title: '12. Cambios a esta política',
        paragraphs: [
          'Si cambiamos esta política, publicaremos la nueva versión aquí con su fecha. Si el cambio es importante, se lo avisaremos por correo y, cuando la ley lo pida, le pediremos de nuevo su consentimiento.',
        ],
      },
    ],
  } satisfies LegalDoc,

  cookies: {
    eyebrow: 'Legal',
    summaryTitle: 'En pocas palabras',
    summary: [
      ANALYTICS
        ? 'Solo activamos la analítica de visitas si usted la acepta. No usamos cookies de publicidad ni de redes sociales.'
        : 'No usamos cookies de analítica, de publicidad ni de redes sociales.',
      'Solo guardamos en su navegador lo necesario para que el sitio funcione: su sesión y su avance en los asistentes.',
      'Puede borrarlo cuando quiera desde su navegador o con «Empezar de nuevo».',
    ],
    sections: [
      {
        id: 'que-son',
        title: '1. Qué son las cookies y el almacenamiento local',
        paragraphs: [
          'Una cookie es un archivo pequeño que un sitio guarda en su navegador. El almacenamiento local cumple una función parecida: permite que el sitio recuerde información en su dispositivo entre una visita y otra.',
        ],
      },
      {
        id: 'cuales',
        title: '2. Qué usamos y para qué',
        paragraphs: [
          'Todo lo que usamos es propio y estrictamente necesario para el funcionamiento del sitio o para algo que usted pidió (por ejemplo, que se guarde su avance). Por eso no necesita su autorización previa. La tabla siguiente muestra cada elemento.',
          ...(ANALYTICS
            ? ['La analítica de visitas es la única excepción: no se carga hasta que usted la acepta en el aviso de cookies, y puede retirar su permiso borrando los datos del sitio en su navegador.']
            : []),
        ],
      },
      {
        id: 'terceros-cookies',
        title: '3. Servicios de terceros',
        paragraphs: [
          'Las fuentes y las imágenes del sitio se sirven desde nuestros propios servidores, así que ningún tercero se entera de su visita. Si toca un enlace de WhatsApp, se abre el sitio o la aplicación de Meta, que aplica sus propias políticas.',
        ],
      },
      {
        id: 'borrar',
        title: '4. Cómo borrarlas',
        paragraphs: [
          'Puede borrar las cookies y el almacenamiento local desde la configuración de su navegador (en la sección de privacidad o datos de sitios). En los asistentes, el botón «Empezar de nuevo» borra su avance. Si borra la cookie de sesión, tendrá que volver a ingresar al panel.',
        ],
      },
      {
        id: 'futuro',
        title: '5. Si esto cambia',
        paragraphs: [
          'Si algún día agregamos cookies de analítica o de publicidad, se lo pediremos antes de activarlas, con la opción de rechazarlas, y actualizaremos esta política.',
        ],
      },
    ],
    table: {
      caption: 'Lo que este sitio guarda en su navegador',
      name: 'Nombre',
      kind: 'Tipo',
      purpose: 'Para qué',
      duration: 'Duración',
      owner: 'De quién',
    },
  },

  /** Aviso del pie de pantalla: queda visible en todas las páginas hasta que la persona lo acepte. */
  notice: {
    text: 'Este sitio solo usa cookies y almacenamiento necesarios para funcionar y para recordar su avance. Sin analítica ni publicidad.',
    /** Con analítica configurada: se pide permiso y no se carga nada hasta que acepte. */
    consentText:
      'Usamos almacenamiento necesario para que el sitio funcione. ¿Nos permite medir las visitas de forma anónima para mejorar el sitio? Sin publicidad.',
    accept: 'Aceptar analítica',
    reject: 'Solo lo necesario',
    change: 'Cambiar mi decisión sobre la analítica',
    more: 'Ver política de cookies',
    ok: 'Aceptar',
    label: 'Aviso de cookies',
  },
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
  lead: 'Las dos traen su panel de administración. La blanca muestra su negocio con un precio fijo; la modular, además, le ayuda a manejarlo.',
  items: [
    {
      id: 'blanca',
      tag: 'Lista para usar',
      name: 'Página blanca',
      summary:
        'Una página lista para su tipo de negocio, que personaliza con su marca, textos, colores y productos. Desde su panel la cambia cuando quiera. Sale al aire en pocos días.',
      audience: 'Ideal para mostrar lo que vende y recibir clientes por WhatsApp, rápido y con una mensualidad fija.',
      points: [
        'Mensualidad fija con IVA incluido: sabe desde el inicio cuánto paga.',
        'En línea en pocos días, sobre un diseño probado para su rubro.',
        'Panel de administración para cambiar textos, fotos, productos y precios sin ayuda.',
        'WhatsApp, horario, ubicación y formulario de contacto listos.',
        'Se ve bien en celular y Google la encuentra.',
        `Pago mensual o anual, con ${TRIAL_DAYS} días de prueba gratis.`,
      ],
      cta: 'Quiero una página blanca',
      previewCta: 'Pruébela en vivo',
    },
    {
      id: 'modular',
      tag: 'Maneja su negocio',
      name: 'Página modular',
      summary:
        'Su página más un panel que trabaja con usted: active solo los módulos que su negocio usa, como citas, reservas, ventas, clientes, promociones o un agente de IA.',
      audience:
        'Ideal para negocios con citas, reservas o ventas que quieren dejar de llevarlas en cuadernos, hojas de cálculo o chats sueltos.',
      points: [
        'Todo lo de la página blanca, más los módulos que elija.',
        'Clientes, citas, ventas y reportes en un solo panel, también desde el celular.',
        'Paga solo lo que activa: descuento desde 3 módulos y un tope mensual.',
        'Pruebe cada módulo en vivo antes de pagar.',
        'Active o apague módulos cuando su negocio cambie.',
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
  priceLine: {
    plan: (name: string) => `Plan ${name}:`,
    change: 'Cambiar',
  },
  hero: {
    eyebrow: 'Página blanca · vista previa',
    title: 'Arme su página en dos minutos',
    lead: 'Elija su tipo de negocio y personalícela paso a paso. Lo que cambie aquí se ve al instante, tal como lo verían sus clientes.',
    badges: ['Sin registro', 'Ocho pasos guiados', 'Nada se envía hasta que usted lo decida'],
  },
  guide: {
    progress: (current: number, total: number) => `Paso ${current} de ${total}`,
    back: 'Atrás',
    next: 'Siguiente',
    restart: 'Empezar de nuevo',
    saved: 'Su avance se guarda en este navegador.',
    editing: 'Está editando',
    stepsNav: 'Pasos de la vista previa',
    tip: 'Todo lo que cambie se ve al instante en la página. También puede tocar cualquier parte de la página para editarla.',
    zones: {
      header: 'la marca',
      hero: 'la portada',
      items: 'los productos',
      contact: 'el contacto',
    },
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
      id: 'secciones',
      title: 'Elija las secciones de su página',
      short: 'Secciones',
      help: 'Muestre u oculte cada sección, cambie el orden con las flechas y escriba sus propios textos. Lo que no cambie usa un ejemplo de su rubro.',
      tip: 'Las secciones con candado vienen en un plan superior: puede probarlas cambiando de plan aquí mismo.',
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
      title: 'Elija su plan y publique',
      short: 'Publicar',
      help: 'Escoja el plan y la forma de pago. La dirección de su página cambia según el plan.',
      tip: 'Publicar aquí es una simulación: no se crea nada real ni se cobra.',
    },
  ],
  fields: {
    name: 'Nombre del negocio',
    logo: 'Logo (opcional)',
    logoButton: 'Subir logo',
    logoReplace: 'Cambiar logo',
    logoRemove: 'Quitar logo',
    shape: 'Forma del logo',
    shapes: { circle: 'Redondo', square: 'Cuadrado' },
    color: 'Color de la marca',
    customColor: 'Otro color',
    font: 'Letra de los títulos',
    headline: 'Frase principal',
    lead: 'Descripción corta',
    ctaLabel: 'Texto del botón',
    cover: 'Foto de portada',
    coverUpload: 'Subir mi foto',
    coverOwn: 'Mi foto',
    coverRemove: 'Quitar foto',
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
    { id: 'rubro', label: 'Ilustración de su negocio' },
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
    noWhatsapp: 'Agregue su WhatsApp en el paso «Contacto»',
    footer: (name: string) => `© 2026 ${name}. Hecho con BVA.`,
  },
  publish: {
    planTitle: 'Plan',
    planFeatures: 'Su plan trae',
    summary: {
      business: 'Plantilla',
      brand: 'Marca',
      color: 'Color',
      items: 'Productos',
      sections: 'Secciones',
      contact: 'WhatsApp',
      plan: 'Plan',
      billing: 'Forma de pago',
      price: 'Precio',
      none: 'Sin agregar',
    },
    button: 'Publicar vista previa',
    stages: ['Optimizando imágenes…', 'Adaptando a celular…', 'Publicando su página…'],
    doneTitle: '¡Su página está lista!',
    doneText:
      'Así se vería en línea. Si le gusta, la dejamos al aire con su dominio en pocos días.',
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
      cover: 'rubro',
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
      cover: 'rubro',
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
      cover: 'rubro',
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
      cover: 'rubro',
      hours: 'Lunes a viernes, 8:00 a. m. a 5:00 p. m.',
      address: 'Escazú, Plaza Itskatzú, oficina 12',
    },
    {
      id: 'salud',
      label: 'Clínica o consultorio',
      hint: 'Tratamientos, citas y confianza',
      name: 'Clínica Vida Plena',
      headline: 'Su salud, sin filas ni esperas',
      lead: 'Médicos y odontólogos certificados. Reserve su cita en línea y reciba un recordatorio por WhatsApp.',
      ctaLabel: 'Reservar cita',
      itemsTitle: 'Tratamientos',
      items: [
        { name: 'Consulta general', price: '₡30 000' },
        { name: 'Limpieza dental', price: '₡25 000' },
        { name: 'Valoración de ortodoncia', price: '₡15 000' },
      ],
      color: '#2f5bff',
      font: 'amigable',
      cover: 'rubro',
      hours: 'Lunes a sábado, 7:00 a. m. a 7:00 p. m.',
      address: 'San Pedro de Montes de Oca, 100 m sur del mall',
    },
    {
      id: 'turismo',
      label: 'Hotel, cabinas o tours',
      hint: 'Habitaciones, tours y reservas',
      name: 'Cabinas Río Celeste',
      headline: 'Despierte junto al río',
      lead: 'Cabinas rodeadas de bosque, desayuno incluido y tours guiados al volcán Tenorio.',
      ctaLabel: 'Ver disponibilidad',
      itemsTitle: 'Tours y experiencias',
      items: [
        { name: 'Tour al Río Celeste', price: '₡25 000' },
        { name: 'Caminata nocturna', price: '₡18 000' },
        { name: 'Paquete fin de semana', price: '₡95 000' },
      ],
      color: '#0f766e',
      font: 'clasica',
      cover: 'rubro',
      hours: 'Recepción todos los días, 7:00 a. m. a 9:00 p. m.',
      address: 'Bijagua de Upala, Alajuela',
    },
  ] satisfies BusinessTemplate[],
}

/* ------------------------------------------------------------------ Páginas de los clientes (completas) */

/** Contenido de las secciones extra de la página de un cliente, según su tipo de negocio. */
/** Datos del negocio para generar sus avisos legales. */
export type LegalCtx = { name: string; contact: string }

export type SiteExtras = {
  about: { title: string; text: string; highlights: readonly string[] }
  testimonials: readonly { name: string; text: string }[]
  faq: readonly { q: string; a: string }[]
  gallery: readonly string[]
  news: readonly { title: string; date: string; text: string }[]
  rooms: readonly { name: string; price: string; detail: string }[]
  promo: { title: string; text: string }
}

export const clientSite = {
  layoutLabel: 'Estilo de la página',
  layouts: [
    { id: 'clasico', label: 'Clásico', hint: 'Foto de fondo con el texto encima' },
    { id: 'moderno', label: 'Moderno', hint: 'Texto y foto lado a lado, tarjetas suaves' },
    { id: 'editorial', label: 'Editorial', hint: 'Títulos grandes, líneas finas y mucho aire' },
  ],
  nav: {
    about: 'Nosotros',
    items: 'Servicios',
    booking: 'Citas',
    rooms: 'Hospedaje',
    shop: 'Tienda',
    testimonials: 'Opiniones',
    gallery: 'Galería',
    faq: 'Preguntas',
    news: 'Novedades',
    contact: 'Contacto',
  },
  sectionLabels: {
    promo: 'Promoción',
    hero: 'Portada',
    about: 'Nosotros',
    items: 'Productos o servicios',
    booking: 'Reserva de citas',
    rooms: 'Hospedaje',
    shop: 'Tienda con carrito',
    testimonials: 'Opiniones',
    lead: 'Formulario de contacto',
    gallery: 'Galería',
    faq: 'Preguntas frecuentes',
    news: 'Novedades',
    contact: 'Contacto y ubicación',
  },
  aboutEyebrow: 'Quiénes somos',
  testimonialsTitle: 'Lo que dicen nuestros clientes',
  /** Marca de las opiniones inventadas de las plantillas (no son de clientes reales). */
  exampleBadge: 'Ejemplo',
  starsLabel: '5 de 5 estrellas',
  galleryTitle: 'Galería',
  faqTitle: 'Preguntas frecuentes',
  newsTitle: 'Novedades',
  booking: {
    title: 'Reserve su cita',
    lead: 'Elija el servicio, el día y la hora. Le llega un recordatorio por WhatsApp.',
    service: 'Servicio',
    day: 'Día',
    time: 'Hora',
    confirm: 'Reservar cita',
    done: (service: string, day: string, time: string) =>
      `Listo: ${service}, ${day.toLowerCase()} a las ${time}. Le enviamos un recordatorio por WhatsApp.`,
    days: ['Hoy', 'Mañana', 'Jueves', 'Viernes', 'Sábado'],
    times: ['9:00', '10:30', '13:00', '15:30', '17:00'],
    taken: 'Ocupado',
  },
  rooms: {
    title: 'Hospedaje',
    lead: 'Disponibilidad en tiempo real. Reserve en línea en menos de un minuto.',
    perNight: 'por noche',
    book: 'Reservar',
    booked: 'Reservada ✓',
  },
  shop: {
    title: 'Tienda en línea',
    lead: 'Pida desde aquí y lo recibe en su casa, o páselo a recoger.',
    add: 'Agregar al carrito',
    added: 'Agregado ✓',
    cart: (n: number) => (n === 1 ? '1 producto' : `${n} productos`),
    checkout: 'Ir a pagar',
  },
  promo: { badge: 'Promoción' },
  lead: {
    title: '¿Le ayudamos?',
    text: 'Déjenos sus datos y le contactamos hoy mismo.',
    name: 'Su nombre',
    phone: 'Su teléfono (opcional)',
    send: 'Quiero que me contacten',
    sent: '¡Gracias! Le contactaremos muy pronto.',
    email: 'Su correo',
    message: '¿En qué le podemos ayudar?',
    sending: 'Enviando…',
    error: 'No se pudo enviar. Inténtelo de nuevo en un momento.',
    code: (code: string) => `Su código de solicitud: ${code}. Guárdelo por si necesita consultarla.`,
    consent: (name: string) => `Acepto que ${name} use mis datos solo para contactarme.`,
    consentError: 'Marque la casilla para que podamos contactarle.',
    privacyLink: 'Ver aviso de privacidad',
  },
  /**
   * Avisos legales de la página de cada cliente, generados con su nombre. El negocio es el
   * responsable de los datos de sus clientes y BVA el encargado (Ley 8968): ver /terminos §10.
   */
  legal: {
    nav: { privacidad: 'Privacidad', cookies: 'Cookies', ia: 'Uso de IA' },
    close: 'Cerrar',
    poweredBy: 'Sitio y datos protegidos por BVA Business Solutions',
    docs: {
      privacidad: {
        title: 'Aviso de privacidad',
        body: ({ name, contact }: LegalCtx) => [
          `${name} es responsable de los datos que usted deja en este sitio (formularios, citas, reservas y pedidos) y los usa solo para atender su solicitud.`,
          `El sitio lo administra BVA Business Solutions, que trata esos datos por cuenta de ${name} como encargado, con medidas de seguridad y sin usarlos para fines propios, según la Ley 8968 de Costa Rica.`,
          `Puede pedir ver, corregir o borrar sus datos, o retirar su autorización, escribiendo a ${name}${contact ? ` (${contact})` : ''}.`,
        ],
      },
      cookies: {
        title: 'Cookies',
        body: (_: LegalCtx) => [
          'Este sitio solo usa el almacenamiento necesario para funcionar (por ejemplo, recordar su carrito o su reserva mientras navega).',
          'No usa cookies de publicidad ni de seguimiento. Si eso cambia, se le pedirá permiso antes.',
        ],
      },
      ia: {
        title: 'Uso de inteligencia artificial',
        body: ({ name }: LegalCtx) => [
          `El chat de este sitio es un asistente automático de ${name}: responde con la información del negocio y puede equivocarse.`,
          'Los temas importantes (precios finales, pagos, salud o asuntos legales) los confirma siempre una persona del negocio.',
          'Las conversaciones se procesan con un proveedor de IA que puede estar fuera de Costa Rica.',
        ],
      },
    },
  },
  chat: {
    open: 'Abrir chat',
    close: 'Cerrar chat',
    title: (name: string) => `Asistente de ${name}`,
    greeting: '¡Hola! Soy el asistente virtual. ¿En qué le ayudo?',
    quick: ['¿Cuál es el horario?', '¿Dónde están?', 'Quiero reservar'],
    hoursAnswer: (hours: string) => `Nuestro horario es: ${hours}.`,
    addressAnswer: (address: string) => `Estamos en ${address}. ¿Le comparto la ubicación?`,
    bookAnswer:
      'Con gusto. Puede hacerlo aquí mismo en la página, o le paso con alguien del equipo.',
  },
  social: ['Facebook', 'Instagram', 'WhatsApp'],
  newsletter: 'Reciba nuestras novedades',
  extras: {
    cafeteria: {
      about: {
        title: 'Café de verdad, desde 2014',
        text: 'Somos una familia de caficultores de Tarrazú. Tostamos cada semana y preparamos cada taza con calma, como en casa.',
        highlights: ['Grano 100 % costarricense', 'Repostería hecha aquí', 'Opciones sin lactosa'],
      },
      testimonials: [
        {
          name: 'Daniela M.',
          text: 'El mejor chorreado de Escalante. Siempre que paso, me llevo un queque.',
        },
        { name: 'Óscar R.', text: 'Pido por WhatsApp y en 10 minutos está listo. Muy amables.' },
        { name: 'Lucía V.', text: 'Ambiente tranquilo para trabajar y el wifi vuela.' },
      ],
      faq: [
        {
          q: '¿Tienen opciones veganas?',
          a: 'Sí: leche de almendra o avena y dos postres veganos cada día.',
        },
        {
          q: '¿Hacen pedidos para eventos?',
          a: 'Sí, con 48 horas de anticipación. Escríbanos por WhatsApp.',
        },
        { q: '¿Venden el café en grano?', a: 'Sí, en bolsas de 340 g y 1 kg, molido a su gusto.' },
      ],
      gallery: ['Nuestra barra', 'Tostado de la semana', 'Repostería del día', 'Terraza'],
      news: [
        {
          title: 'Nuevo café de temporada',
          date: 'Noviembre',
          text: 'Llegó la cosecha de este año: notas de chocolate y naranja.',
        },
        {
          title: 'Horario de diciembre',
          date: 'Diciembre',
          text: 'Abrimos también los domingos de 8:00 a. m. a 2:00 p. m.',
        },
      ],
      rooms: [],
      promo: { title: '2x1 en capuchinos los martes', text: 'Todo el mes, de 2:00 a 5:00 p. m.' },
    },
    belleza: {
      about: {
        title: 'Un espacio para usted',
        text: 'Estilistas certificadas, productos profesionales y un ambiente tranquilo. Atendemos con cita para que nunca espere.',
        highlights: ['Productos libres de crueldad', 'Atención con cita', 'Estacionamiento propio'],
      },
      testimonials: [
        {
          name: 'Andrea S.',
          text: 'Me encantó el corte y el trato. Reservé desde la página en un minuto.',
        },
        { name: 'Karla P.', text: 'El manicure en gel me duró tres semanas perfecto.' },
        { name: 'María J.', text: 'Siempre puntuales y muy higiénicas. Las recomiendo.' },
      ],
      faq: [
        {
          q: '¿Necesito cita?',
          a: 'Sí, así le garantizamos su espacio. Puede reservar aquí mismo.',
        },
        {
          q: '¿Qué pasa si llego tarde?',
          a: 'Le esperamos 10 minutos; después reprogramamos sin costo.',
        },
        { q: '¿Aceptan SINPE Móvil?', a: 'Sí, SINPE, tarjeta y efectivo.' },
      ],
      gallery: ['Nuestro salón', 'Color y balayage', 'Uñas en gel', 'Zona de lavado'],
      news: [
        {
          title: 'Nueva estilista en el equipo',
          date: 'Noviembre',
          text: 'Bienvenida Paola, especialista en rizos.',
        },
        {
          title: 'Tratamiento de temporada',
          date: 'Diciembre',
          text: 'Hidratación profunda con aceite de argán.',
        },
      ],
      rooms: [],
      promo: { title: '20 % en tinte completo', text: 'Reservando de lunes a miércoles este mes.' },
    },
    taller: {
      about: {
        title: 'Mecánicos de confianza',
        text: 'Más de 15 años reparando carros en Alajuela. Le explicamos qué tiene su carro y le damos la cotización antes de tocar nada.',
        highlights: ['Garantía de 3 meses', 'Diagnóstico por computadora', 'Repuestos originales'],
      },
      testimonials: [
        {
          name: 'Jorge A.',
          text: 'Me mandaron fotos del problema y el precio por WhatsApp. Cero sorpresas.',
        },
        { name: 'Silvia C.', text: 'Rápidos y honestos. Ya es mi taller de siempre.' },
        { name: 'Pablo N.', text: 'Me entregaron el carro el mismo día, como prometieron.' },
      ],
      faq: [
        { q: '¿Atienden sin cita?', a: 'Sí, pero con cita le atendemos en el momento.' },
        { q: '¿Dan garantía?', a: 'Tres meses en mano de obra y la del fabricante en repuestos.' },
        { q: '¿Revisan para la RTV?', a: 'Sí, hacemos la pre-revisión completa antes de su cita.' },
      ],
      gallery: ['Nuestro taller', 'Diagnóstico', 'Frenos y suspensión', 'Entrega'],
      news: [
        {
          title: 'Revisión gratis de frenos',
          date: 'Noviembre',
          text: 'Para todos los clientes antes de las vacaciones.',
        },
        {
          title: 'Nuevo equipo de diagnóstico',
          date: 'Octubre',
          text: 'Ahora leemos todos los sistemas de los carros híbridos.',
        },
      ],
      rooms: [],
      promo: {
        title: 'Cambio de aceite + revisión gratis',
        text: 'Agendando por la página este mes.',
      },
    },
    profesional: {
      about: {
        title: 'Sus números, en orden',
        text: 'Contadores públicos autorizados que hablan claro. Llevamos la contabilidad de más de 120 pymes en Costa Rica.',
        highlights: ['Contadores incorporados', 'Precio fijo al mes', 'Atención en línea'],
      },
      testimonials: [
        {
          name: 'Ricardo F.',
          text: 'Por fin entiendo mis impuestos. Responden rápido y sin enredos.',
        },
        { name: 'Ana Lucía B.', text: 'Me ayudaron a pasar al régimen general sin multas.' },
        { name: 'Esteban Q.', text: 'Precio justo y siempre a tiempo con Hacienda.' },
      ],
      faq: [
        {
          q: '¿Atienden a personas físicas?',
          a: 'Sí, a profesionales independientes y a empresas.',
        },
        {
          q: '¿Pueden hacer la declaración de renta?',
          a: 'Sí, y le explicamos cada rubro antes de presentarla.',
        },
        {
          q: '¿Las reuniones son en línea?',
          a: 'Como prefiera: en línea o en nuestra oficina de Escazú.',
        },
      ],
      gallery: ['Nuestra oficina', 'Sala de reuniones', 'Equipo', 'Capacitaciones'],
      news: [
        {
          title: 'Cambios en el IVA para 2027',
          date: 'Noviembre',
          text: 'Le resumimos qué cambia y cómo prepararse.',
        },
        {
          title: 'Charla gratuita para pymes',
          date: 'Diciembre',
          text: 'Facturación electrónica sin miedo, el 5 de diciembre.',
        },
      ],
      rooms: [],
      promo: {
        title: 'Primer mes a mitad de precio',
        text: 'Para empresas nuevas que se unan este mes.',
      },
    },
    salud: {
      about: {
        title: 'Atención cercana y a tiempo',
        text: 'Un equipo de médicos y odontólogos que le explica cada tratamiento con calma. Agenda en línea, sin filas y con recordatorios.',
        highlights: [
          'Profesionales colegiados',
          'Citas en línea las 24 horas',
          'Aceptamos seguros médicos',
        ],
      },
      testimonials: [
        {
          name: 'Marcela G.',
          text: 'Me atendieron puntual y me explicaron todo. La limpieza no dolió nada.',
        },
        {
          name: 'Andrés L.',
          text: 'Reservé por la página a las 11 p. m. y al otro día ya me estaban atendiendo.',
        },
        {
          name: 'Sofía R.',
          text: 'El recordatorio por WhatsApp me salvó: siempre se me olvidan las citas.',
        },
      ],
      faq: [
        {
          q: '¿Atienden con seguro médico?',
          a: 'Sí, trabajamos con las principales aseguradoras del país.',
        },
        {
          q: '¿Puedo cambiar la hora de mi cita?',
          a: 'Sí, hasta 4 horas antes desde el enlace del recordatorio.',
        },
        { q: '¿Atienden niños?', a: 'Sí, contamos con odontopediatría los sábados.' },
      ],
      gallery: ['Sala de espera', 'Consultorio', 'Equipo médico', 'Recepción'],
      news: [
        {
          title: 'Campaña de limpieza dental',
          date: 'Noviembre',
          text: '15 % de descuento en limpiezas durante todo el mes.',
        },
        {
          title: 'Nuevo horario sabatino',
          date: 'Diciembre',
          text: 'Ahora atendemos los sábados hasta las 3:00 p. m.',
        },
      ],
      rooms: [],
      promo: {
        title: 'Limpieza dental con 15 % de descuento',
        text: 'Reservando en línea este mes.',
      },
    },
    soda: {
      about: {
        title: 'Sazón de casa desde 1998',
        text: 'Doña Marta y su familia cocinan cada mañana con productos del mercado de Heredia. Porciones generosas y precios de barrio.',
        highlights: [
          'Comida típica hecha al momento',
          'Pedidos para llevar',
          'Almuerzos para empresas',
        ],
      },
      testimonials: [
        {
          name: 'Luis M.',
          text: 'El mejor casado de Heredia. Pido por la página y en 15 minutos está listo.',
        },
        {
          name: 'Karina V.',
          text: 'El gallo pinto como el de mi abuela. Y el batido de cas, buenísimo.',
        },
        {
          name: 'Equipo de Contabilidad Z',
          text: 'Pedimos almuerzos para la oficina todos los viernes. Siempre a tiempo.',
        },
      ],
      faq: [
        { q: '¿Hacen entregas?', a: 'Sí, en un radio de 3 km del centro de Heredia.' },
        {
          q: '¿Tienen opción vegetariana?',
          a: 'Sí, casado vegetariano con tortas de garbanzo todos los días.',
        },
        { q: '¿Aceptan SINPE Móvil?', a: 'Sí, SINPE, tarjeta y efectivo.' },
      ],
      gallery: ['Nuestra cocina', 'Casado del día', 'Desayunos típicos', 'El comedor'],
      news: [
        {
          title: 'Tamales de diciembre',
          date: 'Diciembre',
          text: 'Ya recibimos pedidos de tamales de cerdo y de pollo.',
        },
        {
          title: 'Nuevo horario',
          date: 'Noviembre',
          text: 'Ahora abrimos los domingos de 7:00 a. m. a 1:00 p. m.',
        },
      ],
      rooms: [],
      promo: {
        title: 'Casado + fresco natural a ₡4 200',
        text: 'De lunes a viernes, de 11:00 a. m. a 2:00 p. m.',
      },
    },
    turismo: {
      about: {
        title: 'Hospedaje en medio del bosque',
        text: 'Cinco cabinas a la orilla del río, con desayuno típico incluido. Somos una familia de Bijagua y conocemos cada sendero.',
        highlights: [
          'Desayuno incluido',
          'Guías locales certificados',
          'A 15 minutos del parque nacional',
        ],
      },
      testimonials: [
        {
          name: 'Familia Rojas',
          text: 'Las cabinas impecables y el desayuno delicioso. Volveremos.',
        },
        { name: 'Emma & Tom', text: 'The night walk was the highlight of our trip to Costa Rica!' },
        { name: 'Gabriela T.', text: 'Reservamos en línea y nos esperaban con todo listo.' },
      ],
      faq: [
        { q: '¿El desayuno está incluido?', a: 'Sí, desayuno típico para todos los huéspedes.' },
        { q: '¿Se puede llegar en carro bajo?', a: 'Sí, el camino es asfaltado hasta la entrada.' },
        { q: '¿Aceptan mascotas?', a: 'Sí, en las cabinas 1 y 2, con aviso previo.' },
      ],
      gallery: ['Cabina junto al río', 'Desayuno típico', 'Sendero al volcán', 'Río Celeste'],
      news: [
        {
          title: 'Temporada verde con descuento',
          date: 'Noviembre',
          text: 'Dos noches por el precio de una, de lunes a jueves.',
        },
        {
          title: 'Nuevo tour de aves',
          date: 'Diciembre',
          text: 'Salidas al amanecer con guía especializado.',
        },
      ],
      rooms: [
        { name: 'Cabina estándar', price: '₡45 000', detail: '2 personas · vista al bosque' },
        { name: 'Cabina familiar', price: '₡65 000', detail: '4 personas · cocineta' },
        { name: 'Cabina junto al río', price: '₡78 000', detail: '2 personas · terraza privada' },
      ],
      promo: {
        title: '2 noches por el precio de 1',
        text: 'De lunes a jueves durante la temporada verde.',
      },
    },
  } satisfies Record<string, SiteExtras>,
}

/* ------------------------------------------------------------------ Asistentes: textos comunes */

export const wizard = {
  tipTitle: '¿Primera vez aquí?',
  tipDismiss: 'Entendido',
  restartConfirm: '¿Borrar todo y empezar de nuevo?',
  restartYes: 'Sí, empezar de nuevo',
  restartNo: 'Cancelar',
  previewBigger: 'Ampliar vista',
  previewSmaller: 'Reducir vista',
  edit: (what: string) => `Editar ${what}`,
  stepReady: 'Listo, puede seguir',
  example: 'Ver un ejemplo',
  shortcutBlank: 'Usar esta plantilla y ver precios',
  shortcutBlankHint: '¿Le gusta así? Puede personalizarla después.',
  shortcutModular: 'Ver mi plan sugerido',
  shortcutModularHint: 'Ya le dejamos activos los módulos que más usan negocios como el suyo.',
}

/* ------------------------------------------------------------------ Ayuda para elegir tipo de página */

/** Una necesidad en palabras simples. `id` se traduce a módulos en config/chooser.ts. */
export type ChooserNeed = { id: string; label: string; hint: string }

export const chooser = {
  heroCta: 'Ayúdeme a elegir',
  eyebrow: 'Le ayudamos a elegir',
  title: '¿Qué necesita su negocio?',
  lead: 'Marque lo que quiere que haga su página. Le decimos qué opción le conviene y cuánto costaría, sin compromiso.',
  needsTitle: '1. ¿Qué quiere que haga su página?',
  needsHelp: 'Puede marcar varias.',
  businessTitle: '2. ¿Qué tipo de negocio tiene?',
  resultTitle: 'Le recomendamos',
  see: 'Ver',
  empty: 'Marque al menos una opción y aquí verá su recomendación.',
  why: 'Porque quiere:',
  includes: 'Incluye',
  estimate: 'Precio estimado con pago anual',
  goBlank: 'Ver cómo quedaría mi página',
  goModular: 'Armar mi plan con esto',
  other: {
    blanca: 'Prefiero ver la página modular',
    modular: 'Prefiero algo más simple: página blanca',
  },
  blankReason:
    'Una página blanca alcanza: muestra su negocio y sus clientes le escriben por WhatsApp.',
  modularReason:
    'Necesita funciones que trabajan por usted: la página modular las activa una por una.',
  needs: [
    {
      id: 'mostrar',
      label: 'Mostrar mi negocio y que me escriban',
      hint: 'Portada, servicios, ubicación y WhatsApp',
    },
    { id: 'citas', label: 'Recibir citas', hint: 'Agenda en línea sin anotar a mano' },
    {
      id: 'hospedaje',
      label: 'Recibir reservas de hospedaje o tours',
      hint: 'Habitaciones, cabinas y paquetes',
    },
    {
      id: 'vender',
      label: 'Vender productos y recibir pedidos',
      hint: 'Catálogo, pedidos e inventario',
    },
    { id: 'clientes', label: 'Llevar el control de mis clientes', hint: 'Historial y seguimiento' },
    {
      id: 'promociones',
      label: 'Publicar promociones en mi página',
      hint: 'Descuentos con fecha de inicio y fin',
    },
    { id: 'responder', label: 'Responder mensajes solo', hint: 'Un agente de IA atiende 24/7' },
  ] satisfies ChooserNeed[],
}

/* ------------------------------------------------------------------ Imágenes subidas en las vistas previas */

export const imageUpload = {
  help: 'PNG, JPG o SVG de hasta 2 MB. La imagen no sale de su navegador.',
  tooBig: 'El archivo pesa más de 2 MB. Pruebe con uno más liviano.',
  notImage: 'Ese archivo no es una imagen.',
}

/* ------------------------------------------------------------------ Precios y beneficios */

/** Beneficio de un plan. `when`: siempre, solo en pago mensual o solo en anual. */
export type Benefit = {
  id: string
  label: string
  when: 'siempre' | 'mensual' | 'anual'
  only?: 'blanca' | 'modular'
}

/** Plan de página blanca. El precio vive en config/pricing.ts. */
export type BlankPlan = {
  id: string
  name: string
  tagline: string
  features: readonly string[]
  popular?: boolean
}

export const pricing = {
  billing: {
    group: 'Forma de pago',
    mensual: 'Mensual',
    anual: 'Anual',
    annualBadge: '2 meses gratis',
  },
  perMonth: '/ mes',
  billedYearly: (amount: string) => `Se cobra ${amount} al año`,
  billedMonthly: 'Se cobra mes a mes',
  savings: (amount: string) => `Ahorra ${amount} al año`,
  benefitsTitle: 'Incluye',
  lockedHint: 'Con pago anual',
  note: `Precios en colones, IVA incluido. ${TRIAL_DAYS} días de prueba gratis en cualquier plan. Ofrecemos financiamiento y pago por meses según el proyecto: escríbanos y nos adaptamos a su presupuesto.`,
  benefits: [
    { id: 'prueba', label: `${TRIAL_DAYS} días de prueba gratis`, when: 'siempre' },
    { id: 'servidor', label: 'Su propio servidor y base de datos, solo para su negocio', when: 'siempre' },
    {
      id: 'hosting',
      label: 'Hosting, certificado de seguridad y respaldos diarios',
      when: 'siempre',
    },
    { id: 'soporte', label: 'Soporte por WhatsApp en horario laboral', when: 'siempre' },
    {
      id: 'tope',
      label: 'Tope mensual: nunca paga más de {tope}',
      when: 'siempre',
      only: 'modular',
    },
    { id: 'permanencia', label: 'Sin permanencia: cancele cuando quiera', when: 'mensual' },
    { id: 'meses', label: '2 meses gratis', when: 'anual' },
    { id: 'dominio', label: 'Dominio .com gratis el primer año', when: 'anual' },
    { id: 'instalacion', label: 'Instalación y configuración sin costo', when: 'anual' },
    { id: 'capacitacion', label: 'Capacitación personalizada de 1 hora', when: 'anual' },
    { id: 'migracion', label: 'Migración de sus datos actuales', when: 'anual', only: 'modular' },
  ] satisfies Benefit[],
  blankPlans: [
    {
      id: 'basica',
      name: 'Básica',
      tagline: 'Para estar en línea ya',
      features: [
        'Página de una sección',
        'Panel de administración incluido',
        'Dirección sunegocio.bva.cr',
        'Botón de WhatsApp',
        'Hasta 6 productos o servicios',
      ],
    },
    {
      id: 'negocio',
      name: 'Negocio',
      tagline: 'La que más eligen las pymes',
      popular: true,
      features: [
        'Hasta 5 secciones',
        'Su propio dominio .com',
        'Catálogo de hasta 30 productos',
        'Mapa y formulario de contacto',
        'Estadísticas de visitas',
      ],
    },
    {
      id: 'premium',
      name: 'Premium',
      tagline: 'Para crecer con su negocio',
      features: [
        'Hasta 8 secciones',
        'Catálogo de hasta 100 productos con fotos',
        'Blog o noticias',
        '2 cambios de diseño al mes incluidos',
        'Posicionamiento local en Google',
        'Soporte prioritario',
      ],
    },
  ] satisfies BlankPlan[],
  section: {
    heroCta: 'Ver planes y precios',
    eyebrow: 'Planes y precios',
    title: 'Precios claros, sin sorpresas',
    lead: 'Elija pago mensual o anual. Con el anual recibe 2 meses gratis y beneficios extra.',
    blankTitle: 'Página blanca',
    modularTitle: 'Página modular',
    modularTagline: 'Active solo los módulos que necesita',
    modularFrom: 'Desde',
    modularFeatures: (minModule: string, cap: string) => [
      'Sitio web y panel de administración incluidos',
      `Módulos desde ${minModule} al mes`,
      '−10 % desde 3 módulos y −15 % desde 5',
      `Tope garantizado: nunca más de ${cap} al mes`,
    ],
    blankCta: 'Probar este plan',
    modularCta: 'Arme su plan',
    popular: 'Más elegido',
    capBadge: (cap: string) => `Tope ${cap}`,
  },
}

/* ------------------------------------------------------------------ Página modular: plan mensual */

/** Cifra clave de un módulo. `format` decide cómo se muestra. */
export type ModuleMetric = {
  label: string
  value: number
  format?: 'numero' | 'colones' | 'porcentaje'
}

/** Acción para probar un módulo dentro del panel de ejemplo. */
export type ModuleAction = { label: string; row: (n: number) => string; delta: number }

/** Un módulo que se activa en el panel del cliente. El precio vive en config/pricing.ts. */
export type PlanModule = {
  id: string
  group: 'operacion' | 'ventas' | 'ia'
  name: string
  summary: string
  /** Ejemplo en palabras simples de para qué sirve. */
  example: string
  metric: ModuleMetric
  sample: readonly string[]
  action: ModuleAction
}

/** Tipo de negocio con los módulos que le sugerimos activar primero. */
export type PlanBusiness = { id: string; label: string; hint: string; suggested: readonly string[] }

/** Plantilla de plan: un punto de partida que enciende varios módulos de una vez. */
export type PlanPack = {
  id: 'arranque' | 'crecimiento' | 'total' | 'medida'
  name: string
  summary: string
  popular?: boolean
}

export const modularPlan = {
  hero: {
    eyebrow: 'Página modular · plan mensual',
    title: 'Pague solo por lo que usa',
    lead: 'Elija una plantilla, active los módulos que necesita, pruébelos aquí mismo y póngale su marca. Su mensualidad se calcula al instante.',
    badges: [
      'Tope mensual garantizado',
      '2 meses gratis en pago anual',
      'Pruebe cada módulo aquí mismo',
    ],
  },
  view: {
    label: 'Qué ver',
    panel: 'Mi panel',
    site: 'Mi página',
    siteLabel: (name: string) => `Página pública de ${name}`,
  },
  guide: {
    progress: (current: number, total: number) => `Paso ${current} de ${total}`,
    back: 'Atrás',
    next: 'Siguiente',
    restart: 'Empezar de nuevo',
    saved: 'Su plan se guarda en este navegador.',
    stepsNav: 'Pasos del plan',
    monthly: 'Su mensualidad',
    modulesCount: (n: number) => (n === 1 ? '1 módulo activo' : `${n} módulos activos`),
    addOnTitle: 'Le conviene sumar uno más',
    addOn: (name: string, extra: string, saved: string) =>
      `Con «${name}» su mensualidad sube solo ${extra}: ahorra ${saved} al mes frente a su precio de lista.`,
    addOnFree: (name: string) => `Su plan ya llegó al tope: «${name}» no le sube la mensualidad.`,
    addOnCta: (name: string) => `Activar ${name}`,
    tip: 'Elija su rubro y mire cómo se arma su panel. Puede probar cada módulo con su botón, y la mensualidad se calcula sola.',
    filters: { todos: 'Todos', sugeridos: 'Sugeridos', activos: 'Activos' },
    filtersLabel: 'Mostrar módulos',
    noneInFilter: 'No hay módulos en este filtro.',
    addModules: 'Agregar módulos',
    addModulesHint: 'Active más funciones cuando las necesite',
    seePlan: 'Ver mi plan',
  },
  steps: [
    {
      id: 'negocio',
      title: '¿Qué tipo de negocio tiene?',
      short: 'Negocio',
      help: 'Con su rubro le sugerimos los módulos que más usan negocios como el suyo.',
      tip: 'Todo plan incluye su sitio web y el panel de administración.',
    },
    {
      id: 'plantilla',
      title: 'Elija una plantilla',
      short: 'Plantilla',
      help: 'Cada plantilla enciende un grupo de módulos. Es un punto de partida: en el siguiente paso puede ajustarla.',
      tip: 'Toque «Probar» en cualquier tarjeta del panel para usar ese módulo.',
    },
    {
      id: 'modulos',
      title: 'Active lo que necesita',
      short: 'Módulos',
      help: 'Cada módulo aparece en su panel y se suma a su mensualidad. Lo que no active, no lo paga.',
      tip: 'Desde 3 módulos tiene 10 % de descuento, y desde 5, un 15 %.',
    },
    {
      id: 'marca',
      title: 'Póngale su marca',
      short: 'Marca',
      help: 'Suba su logo, escriba el nombre y elija su color: así se verá el panel de su negocio.',
      tip: 'El color se ajusta solo para que los textos siempre se lean bien.',
    },
    {
      id: 'plan',
      title: 'Su plan',
      short: 'Plan',
      help: 'Elija pago mensual o anual y revise el detalle. Con el anual recibe 2 meses gratis y más beneficios.',
      tip: 'Mensual sin permanencia: si apaga un módulo, deja de pagarlo desde el mes siguiente.',
    },
  ],
  errors: {
    business: 'Elija el tipo de negocio que más se parezca al suyo.',
    pack: 'Elija una plantilla para continuar.',
    modules: 'Active al menos un módulo para armar su plan.',
  },
  groups: {
    operacion: 'Clientes, agenda y reservas',
    ventas: 'Ventas y promociones',
    ia: 'Inteligencia artificial',
  },
  toggle: { on: 'Activo', off: 'Activar', suggested: 'Sugerido' },
  packs: [
    { id: 'arranque', name: 'Arranque', summary: 'Lo esencial para empezar: dos módulos clave.' },
    {
      id: 'crecimiento',
      name: 'Crecimiento',
      summary: 'Los módulos que más usan negocios como el suyo.',
      popular: true,
    },
    { id: 'total', name: 'Todo incluido', summary: 'Los 6 módulos, con el tope mensual.' },
    { id: 'medida', name: 'A su medida', summary: 'Usted elige módulo por módulo.' },
  ] satisfies PlanPack[],
  packMeta: {
    modules: (n: number) => (n === 1 ? '1 módulo' : `${n} módulos`),
    popular: 'Más elegida',
  },
  brand: {
    name: 'Nombre de su negocio',
    logo: 'Logo (opcional)',
    logoButton: 'Subir logo',
    logoReplace: 'Cambiar logo',
    logoRemove: 'Quitar logo',
    color: 'Color de su marca',
    customColor: 'Otro color',
    style: 'Estilo del panel',
    styles: { oscuro: 'Oscuro', claro: 'Claro' },
  },
  panel: {
    url: (slug: string) => `panel.bva.cr/${slug}`,
    label: 'Vista previa de su panel de administración',
    home: 'Inicio',
    business: 'Mi negocio',
    base: 'Sitio web y panel',
    baseSample: ['Su página, usuarios y configuración', 'Siempre incluido en su plan'],
    baseMetric: { label: 'Visitas esta semana', value: 1284 },
    baseAction: {
      label: 'Ver mi sitio',
      row: (n: number) => `Visita nueva desde Google (${n})`,
      delta: 1,
    },
    empty: 'Active un módulo y aparecerá aquí, listo para usar.',
    justOn: 'Recién activado',
    tryHint: 'Toque «Probar» en una tarjeta para usar el módulo.',
  },
  summary: {
    title: 'Detalle mensual',
    base: 'Sitio web y panel (incluido siempre)',
    bundle: (pct: number) => `Descuento por paquete (−${pct} %)`,
    cap: 'Tope mensual aplicado',
    monthly: 'Mensualidad',
    yearly: 'Pago anual (10 meses por 12)',
    want: 'Quiero este plan',
    change: 'Cambiar módulos',
    contactMessage: (summary: string) =>
      `Hola, armé un plan de página modular y me gustaría cotizarlo.\n\n${summary}`,
    lines: {
      business: 'Negocio',
      brand: 'Marca',
      pack: 'Plantilla',
      modules: 'Módulos',
      billing: 'Forma de pago',
      total: 'Mensualidad estimada',
    },
  },
  businesses: [
    {
      id: 'restaurante',
      label: 'Restaurante o cafetería',
      hint: 'Pedidos, promociones y mensajes',
      suggested: ['commerce', 'campaigns', 'ai_agents'],
    },
    {
      id: 'belleza',
      label: 'Salón de belleza o spa',
      hint: 'Citas, clientes y promociones',
      suggested: ['crm', 'appointments', 'campaigns'],
    },
    {
      id: 'turismo',
      label: 'Hotel, cabinas o tours',
      hint: 'Reservas, clientes y temporadas',
      suggested: ['crm', 'tourism', 'campaigns'],
    },
    {
      id: 'taller',
      label: 'Taller o servicio técnico',
      hint: 'Citas y clientes',
      suggested: ['crm', 'appointments'],
    },
    {
      id: 'tienda',
      label: 'Tienda o comercio',
      hint: 'Catálogo, pedidos y promociones',
      suggested: ['crm', 'commerce', 'campaigns'],
    },
    {
      id: 'profesional',
      label: 'Servicios profesionales',
      hint: 'Consultas, clientes y asistente',
      suggested: ['crm', 'appointments', 'ai_agents'],
    },
    { id: 'otro', label: 'Otro tipo de negocio', hint: 'Elija usted cada módulo', suggested: [] },
  ] satisfies PlanBusiness[],
  modules: [
    {
      id: 'crm',
      group: 'operacion',
      name: 'Clientes (CRM)',
      summary: 'Clientes y oportunidades en un solo lugar, con historial y seguimiento.',
      example:
        'Antes de atender a Ana ve que vino 4 veces, qué compró y que le quedó pendiente una cotización.',
      metric: { label: 'Clientes activos', value: 248 },
      sample: [
        'Ana Rojas · cliente frecuente',
        'Luis Mora · cotización enviada',
        'Carla Solís · cliente nueva',
      ],
      action: {
        label: 'Agregar cliente',
        row: (n) => `Cliente de prueba ${n} · registrado ahora`,
        delta: 1,
      },
    },
    {
      id: 'appointments',
      group: 'operacion',
      name: 'Citas y agenda',
      summary: 'Agenda en línea: sus clientes reservan solos y usted ve el día completo.',
      example:
        'Su cliente elige «corte, jueves 3 p. m.» desde su página y la cita aparece en su agenda. Usted ya no anota citas en un cuaderno.',
      metric: { label: 'Citas hoy', value: 12 },
      sample: [
        '9:00 · Ana Rojas · Corte',
        '10:30 · Luis Mora · Revisión',
        '13:00 · Carla Solís · Consulta',
      ],
      action: {
        label: 'Agendar cita',
        row: (n) => `${14 + n}:00 · Cliente de prueba ${n} · nueva`,
        delta: 1,
      },
    },
    {
      id: 'tourism',
      group: 'operacion',
      name: 'Turismo: propiedades y reservas',
      summary: 'Habitaciones, cabinas o tours con disponibilidad y reservas en línea.',
      example:
        'Una pareja reserva la cabina 2 del viernes al domingo desde su página, y esas noches quedan bloqueadas para nadie más.',
      metric: { label: 'Reservas este mes', value: 34 },
      sample: [
        'Cabina 2 · 2 noches · Ana Rojas',
        'Tour al volcán · 4 personas',
        'Habitación doble · fin de semana',
      ],
      action: {
        label: 'Simular reserva',
        row: (n) => `Reserva ${n} · habitación doble · 2 noches`,
        delta: 1,
      },
    },
    {
      id: 'commerce',
      group: 'ventas',
      name: 'Comercio: productos, pedidos e inventario',
      summary: 'Catálogo con pedidos desde su página y control de existencias.',
      example:
        'Un cliente arma su pedido de 3 productos en su página; a usted le llega completo y el inventario se descuenta solo.',
      metric: { label: 'Pedidos hoy', value: 9 },
      sample: [
        'Pedido 1043 · ₡12 500 · en preparación',
        'Pedido 1042 · ₡8 900 · entregado',
        'Café molido 1 kg · quedan 4',
      ],
      action: {
        label: 'Simular pedido',
        row: (n) => `Pedido ${1043 + n} · ₡9 800 · nuevo`,
        delta: 1,
      },
    },
    {
      id: 'campaigns',
      group: 'ventas',
      name: 'Promociones y campañas',
      summary: 'Promociones con fecha de inicio y fin que aparecen solas en su página.',
      example:
        'Programa «2x1 los martes» del 1 al 31 de diciembre: aparece en su página ese mes y desaparece sola al terminar.',
      metric: { label: 'Promociones activas', value: 2 },
      sample: ['Black Friday · 20 % en todo', '2x1 los martes', 'Envío gratis sobre ₡20 000'],
      action: {
        label: 'Lanzar promoción',
        row: (n) => `Promoción ${n} · publicada en su página`,
        delta: 1,
      },
    },
    {
      id: 'ai_agents',
      group: 'ia',
      name: 'Agentes de inteligencia artificial',
      summary:
        'Asistentes que responden por WhatsApp y en su sitio con la información de su negocio.',
      example:
        'A las 10 p. m. alguien pregunta «¿abren el domingo?» y el agente responde al instante con su horario real.',
      metric: { label: 'Conversaciones hoy', value: 37 },
      sample: [
        '«¿Abren el domingo?» · respondida',
        '«Quiero una cita» · agendada',
        '«¿Cuánto cuesta?» · respondida',
      ],
      action: {
        label: 'Simular mensaje',
        row: (n) => `«¿Tienen espacio hoy?» (${n}) · respondida`,
        delta: 1,
      },
    },
  ] satisfies PlanModule[],
}

/** Panel de super administrador (/admin). Los datos de ejemplo viven en config/adminDemo.ts. */
export const admin = {
  title: 'Panel de super administrador',
  description: 'Gestión de empresas, módulos, campañas, solicitudes y agentes de IA.',
  session: 'Sesión: 5 min de inactividad',
  theme: { label: 'Modo oscuro', light: 'Claro', dark: 'Oscuro' },
  sectionsLabel: 'Secciones del panel',
  pagination: {
    label: 'Paginación',
    previous: 'Anterior',
    next: 'Siguiente',
    range: (from: number, to: number, total: number) => `${from}–${to} de ${total}`,
    page: (n: number) => `Página ${n}`,
  },
  tabs: [
    { id: 'overview', label: 'Resumen' },
    { id: 'tenants', label: 'Empresas' },
    { id: 'subscriptions', label: 'Suscripciones' },
    { id: 'payments', label: 'Pagos' },
    { id: 'income', label: 'Ingresos' },
    { id: 'agentSales', label: 'Venta de agentes' },
    { id: 'audit', label: 'Bitácora' },
    { id: 'campaigns', label: 'Promociones' },
    { id: 'requests', label: 'Solicitudes' },
    { id: 'agents', label: 'Agentes de IA' },
    { id: 'deletions', label: 'Bajas de cuenta' },
    { id: 'security', label: 'Seguridad' },
  ],
  deletions: {
    title: 'Bajas de cuenta',
    lead: 'Usuarios de empresas que pidieron dar de baja su cuenta (Ley 8968). Completar borra su nombre y correo, desactiva la cuenta y cierra sus sesiones. Datos reales del servidor.',
    pending: 'En revisión',
    all: 'Todas',
    empty: 'No hay solicitudes de baja.',
    row: (tenant: string, user: string) => `Empresa ${tenant} · usuario ${user}`,
    complete: 'Completar baja',
    reject: 'Rechazar',
    confirm: { completed: '¿Anonimizar esta cuenta? No se puede deshacer.', rejected: '¿Rechazar esta solicitud?' },
    yes: 'Sí, confirmar',
    no: 'Cancelar',
    statuses: { pending: 'En revisión', completed: 'Completada', rejected: 'Rechazada' },
    noSession: 'Esta sección usa datos reales: inicie sesión como super administrador.',
    error: 'No se pudo cargar o actualizar. Inténtelo de nuevo.',
  },
  overview: { title: 'Resumen general', recent: 'Movimientos recientes' },
  tenants: {
    title: 'Empresas',
    lead: 'Marque los módulos que cada cliente puede ver. Los cambios quedan en la bitácora.',
  },
  income: { title: 'Ingresos por mes (₡ millones)' },
  audit: {
    title: 'Bitácora de movimientos',
    lead: 'Registro permanente: no se puede editar ni borrar.',
  },
  campaigns: {
    title: 'Promociones y campañas',
    lead: 'Se muestran en el sitio de cada cliente con el módulo Campañas activo.',
  },
  requests: { title: 'Solicitudes (CRM)', lead: 'Clientes que contactaron o compraron.' },
  agents: {
    title: 'Agentes de inteligencia artificial',
    lead: 'Licencias de cada empresa y su uso del mes. La membresía de agentes se cobra aparte de la página.',
    active: 'Licencias activas',
    income: 'Ingreso mensual por agentes',
    near: 'Cerca del límite',
    offerExtra: (price: string) => `Ofrecer extras: ${price} por 100 ejecuciones`,
    catalogTitle: 'Catálogo y precios',
    catalogLead: 'Los mismos precios que ve el público en /servicios/agentes (config/agents.ts).',
    cols: { tenant: 'Empresa', agent: 'Agente', license: 'Licencia / mes', usage: 'Uso del mes', status: 'Estado', included: 'Ejecuciones incluidas' },
  },
  security: {
    title: 'Bloqueos activos',
    lead: 'Solo el super administrador puede liberarlos.',
    release: 'Liberar',
    released: 'Liberado',
  },
  preview: {
    page: 'Página pública',
    panel: 'Panel del cliente',
    desktop: 'Computadora',
    mobile: 'Celular',
    full: 'Pantalla completa',
    close: 'Cerrar (Esc)',
    label: (name: string) => `Página de ${name}`,
    sections: 'Secciones de esta página',
    byPlan: (plan: string) => `Según el plan ${plan}`,
    byModules: 'Una sección por cada módulo activo',
    fromModule: 'módulo',
    chat: 'Chat del asistente',
  },
  design: {
    title: 'Diseño de la página',
    lead: 'Cambie el estilo, el color o la letra: la página se actualiza al instante.',
    layout: 'Estilo',
    color: 'Color',
    font: 'Letra',
    blocksTitle: 'Secciones de la página',
    blocksLead: 'El mismo editor que usa el cliente: ordene, muestre u oculte secciones y edite sus textos. Lo que su plan no incluye aparece con candado.',
  },
  sessionCheck: 'Verificando su sesión…',
  offlineNotice:
    'Sin conexión con el servidor: se muestra la demostración con datos de ejemplo. Al conectarse, el panel pedirá iniciar sesión.',
  signedIn: (name: string) => `Sesión de ${name} · se cierra tras 5 min sin actividad`,
  logout: 'Cerrar sesión',
  companies: {
    title: 'Empresas',
    lead: 'Páginas blancas y modulares de sus clientes: plan, forma de pago, mensualidad y estado.',
    search: 'Buscar empresa',
    add: 'Agregar empresa',
    view: 'Ver',
    empty: 'No hay empresas con ese filtro.',
    kinds: { todas: 'Todas', blanca: 'Página blanca', modular: 'Página modular' },
    head: ['Empresa', 'Tipo y plan', 'Pago', 'Mensualidad', 'Próximo cobro', 'Estado', ''],
    count: (n: number) => (n === 1 ? '1 empresa' : `${n} empresas`),
  },
  detail: {
    back: 'Volver a empresas',
    since: 'Cliente desde',
    nextCharge: 'Próximo cobro',
    monthly: 'Mensualidad',
    billing: 'Forma de pago',
    suspend: 'Suspender',
    reactivate: 'Reactivar',
    toAnnual: 'Pasar a pago anual',
    toMonthly: 'Pasar a pago mensual',
    modules: 'Módulos activos',
    modulesLead: 'Lo que el cliente ve en su panel. Cada cambio ajusta la mensualidad.',
    plan: 'Plan de la página',
    preview: 'Así se ve su página',
    previewPanel: 'Así se ve su panel',
    payments: 'Pagos de esta empresa',
    noPayments: 'Todavía no tiene pagos (está en periodo de prueba).',
  },
  newCompany: {
    title: 'Agregar empresa',
    lead: `Empieza con ${TRIAL_DAYS} días de prueba. Al terminar, se cobra según la forma de pago.`,
    name: 'Nombre de la empresa',
    email: 'Correo del responsable',
    business: 'Tipo de negocio',
    kind: 'Tipo de página',
    plan: 'Plan',
    modules: 'Módulos',
    billing: 'Forma de pago',
    price: 'Mensualidad estimada',
    create: 'Crear empresa',
    cancel: 'Cancelar',
    created: (name: string) => `${name} quedó creada en periodo de prueba.`,
    errors: {
      name: 'Escriba el nombre de la empresa.',
      email: 'Escriba un correo válido.',
      modules: 'Active al menos un módulo.',
      duplicate: 'Ya existe una empresa con ese nombre.',
    },
  },
  subscriptions: {
    title: 'Suscripciones',
    lead: 'Quién paga, cuánto, cada cuánto y cuándo toca el próximo cobro.',
    mrr: 'Ingreso mensual recurrente',
    arr: 'Equivale al año',
    active: 'Activas',
    trial: 'En prueba',
    attention: 'Por vencer o vencidas',
    head: ['Empresa', 'Plan', 'Pago', 'Mensualidad', 'Próximo cobro', 'Estado'],
    filters: {
      todas: 'Todas',
      'Al día': 'Al día',
      'Por vencer': 'Por vencer',
      Vencida: 'Vencidas',
      'En prueba': 'En prueba',
      Suspendida: 'Suspendidas',
    },
  },
  payments: {
    title: 'Pagos',
    lead: 'Cobros de los últimos meses. Los pendientes se pueden marcar como pagados.',
    collected: 'Cobrado este mes',
    pending: 'Pendiente de cobro',
    rejected: 'Rechazados',
    head: ['Fecha', 'Empresa', 'Concepto', 'Método', 'Monto', 'Estado', ''],
    markPaid: 'Marcar como pagado',
    filters: {
      todos: 'Todos',
      Pagado: 'Pagados',
      Pendiente: 'Pendientes',
      Rechazado: 'Rechazados',
    },
    concept: { mensual: 'Mensualidad', anual: 'Pago anual' },
  },
  stats: {
    active: 'Empresas activas',
    mrr: 'Ingreso mensual',
    trial: 'En prueba',
    pending: 'Pagos pendientes',
  },
} as const

/** Panel del cliente (/mi-negocio): lo que ve una empresa al iniciar sesión. */
/** Desglose de la mensualidad y propuesta de mejora, en la pestaña «Plan» de /panel. */
export const planProposal = {
  title: 'Su mensualidad, en detalle',
  lead: 'Calculada con los mismos precios de nuestra página.',
  base: 'Página y panel de administración',
  modulesTitle: 'Módulos activos',
  bundle: (pct: number) => `Descuento por paquete (${pct} %)`,
  cap: 'Tope mensual: nunca paga más que esto',
  monthly: 'Su mensualidad',
  billing: { mensual: 'Pago mensual', anual: 'Pago anual (2 meses gratis)' } as Record<string, string>,
  proposalTitle: 'Nuestra propuesta para usted',
  annualTitle: 'Pase a pago anual',
  annualBody: (perYear: string, savings: string) =>
    `Con un solo pago de ${perYear} al año ahorra ${savings}: dos meses sin costo, con los mismos módulos.`,
  annualDone: 'Ya paga de forma anual: tiene sus dos meses gratis.',
  addTitle: 'Módulos que puede sumar',
  addBody: 'Lo que subiría su mensualidad con cada uno, ya con el descuento por paquete.',
  allIn: 'Ya tiene todos los módulos: su plan está completo y pagando el tope.',
  perMonth: 'al mes',
  contact: 'Quiero este cambio',
  contactMessage: (company: string) => `Hola BVA, soy de ${company} y quiero revisar mi plan.`,
} as const

/* ------------------------------------------------------------------ Recorrido de servicios (scroll) */

/** Un capítulo del recorrido: texto a un lado y su ilustración en vivo al otro. */
export type StoryChapter = {
  id: 'bva' | 'blanca' | 'modular' | 'medida' | 'acompanamiento'
  eyebrow: string
  title: string
  text: string
  points: readonly string[]
  /** Enlace opcional para probarlo ya. */
  try?: { label: string; path: 'blankPreview' | 'modularPlan' | 'customIdea' }
}

export const story = {
  eyebrow: 'Cómo funciona',
  title: 'Le explicamos todo en un minuto',
  lead: 'Baje con calma o use «Continuar». Al final elige por dónde empezar: no hay respuestas incorrectas.',
  next: 'Continuar',
  toChoices: 'Ver mis opciones',
  progress: (current: number, total: number) => `${current} de ${total}`,
  navLabel: 'Capítulos del recorrido',
  chapters: [
    {
      id: 'bva',
      eyebrow: 'Somos BVA',
      title: 'Soluciones empresariales, no solo páginas',
      text: 'Ayudamos a pymes de Costa Rica a vender más y trabajar menos: con su página, con automatizaciones, con agentes de inteligencia artificial o con un sistema hecho para su negocio.',
      points: [
        'Le hablamos claro: sin tecnicismos y con el precio desde el inicio.',
        'Empezamos por lo que más tiempo le quita hoy.',
        'Crece con usted: puede sumar funciones cuando las necesite.',
      ],
    },
    {
      id: 'blanca',
      eyebrow: 'Opción 1 · Página blanca',
      title: 'Una página lista, con su marca, en pocos días',
      text: 'Parte de un diseño probado para su tipo de negocio. Usted pone su logo, colores, fotos, textos y productos, y queda en línea con WhatsApp, horario y ubicación.',
      points: [
        'Sin escribir código: la arma en minutos y la ve en vivo.',
        'Incluye su panel de administración para editarla cuando quiera.',
        'Se ve bien en celular y Google la encuentra.',
        'Ideal si quiere presencia en línea rápido y a bajo costo.',
      ],
      try: { label: 'Probar la página blanca', path: 'blankPreview' },
    },
    {
      id: 'modular',
      eyebrow: 'Opción 2 · Página modular',
      title: 'Su página más módulos que manejan su negocio',
      text: 'Elige solo los módulos que usa: citas, reservas, tienda, clientes, promociones o un agente de IA. Paga por lo que activa y lo administra todo desde su panel.',
      points: [
        'Pruebe cada módulo aquí mismo, antes de pagar nada.',
        'Su mensualidad se calcula al instante, con descuento desde 3 módulos y un tope.',
        'Encienda o apague módulos cuando su negocio cambie.',
      ],
      try: { label: 'Armar mi plan modular', path: 'modularPlan' },
    },
    {
      id: 'medida',
      eyebrow: 'Opción 3 · A su medida',
      title: '¿Necesita algo distinto? Construyamos su idea',
      text: 'Un sistema interno, una aplicación, una plataforma para sus clientes, automatizar un proceso o conectar los programas que ya usa. Usted nos cuenta el problema y diseñamos la solución.',
      points: [
        'Le ayudamos a aterrizar la idea, aunque no sepa de tecnología.',
        'Recibe una propuesta escrita con alcance, plazos y precio.',
        'Si ya existe algo más simple que lo resuelva, se lo decimos.',
      ],
      try: { label: 'Contar mi idea', path: 'customIdea' },
    },
    {
      id: 'acompanamiento',
      eyebrow: 'Siempre con usted',
      title: 'De la idea a su negocio funcionando',
      text: 'Elija la opción que elija, el camino es el mismo: le contactamos, armamos su solución con usted, la publicamos y le acompañamos cada mes. Con su código de seguimiento ve en qué va.',
      points: [
        `Respuesta en ${RESPONSE_TIME}, pida el servicio que pida.`,
        `${TRIAL_DAYS} días de prueba gratis en las páginas.`,
        'Soporte por WhatsApp y respaldos diarios.',
      ],
    },
  ] satisfies StoryChapter[],
  visual: {
    services: ['Páginas web', 'Automatización', 'Inteligencia artificial', 'Sistemas a la medida'],
    blankBrand: 'Su negocio',
    blankHeadline: 'Su frase principal aquí',
    blankCta: 'Escríbanos',
    blankItems: ['Producto', 'Servicio', 'Promoción'],
    panelTitle: 'Panel de su negocio',
    panelModules: ['Citas', 'Clientes', 'Tienda', 'Agente de IA'],
    panelStat: 'Citas de hoy',
    ideaNodes: ['Su idea', 'Diseño', 'Su solución'],
    ideaKinds: ['Sistema', 'App', 'Automatización', 'IA'],
  },
}

/** Los tres caminos para empezar: al final del recorrido y en la portada. */
export type PathCard = {
  id: 'blanca' | 'modular' | 'medida'
  tag: string
  title: string
  text: string
  bestFor: string
  price: string
  cta: string
}

export const paths = {
  eyebrow: 'Elija por dónde empezar',
  title: '¿Qué necesita su negocio?',
  lead: 'Las tres opciones incluyen acompañamiento y se pueden combinar después.',
  agentsBand: {
    title: 'Súmele agentes de IA a cualquier opción',
    text: 'Asistentes que responden clientes, confirman citas, cobran y cuidan su inventario todos los días. Membresía aparte, por agente o en paquete.',
    cta: 'Ver agentes de IA',
  },
  bestFor: 'Ideal para',
  items: [
    {
      id: 'blanca',
      tag: 'La más rápida',
      title: 'Página blanca',
      text: 'Un sitio listo para su negocio, con su marca y su panel, en pocos días.',
      bestFor: 'mostrar lo que vende y recibir clientes por WhatsApp.',
      price: 'Mensualidad fija según el plan',
      cta: 'Armar mi página blanca',
    },
    {
      id: 'modular',
      tag: 'La más elegida',
      title: 'Página modular',
      text: 'Su sitio y un panel con los módulos que su negocio usa.',
      bestFor: 'citas, reservas, ventas, clientes o un agente de IA.',
      price: 'Pague solo los módulos que activa',
      cta: 'Armar mi plan',
    },
    {
      id: 'medida',
      tag: 'Para lo que no existe',
      title: 'Construyamos su idea',
      text: 'Un sistema, una aplicación o una automatización hecha para usted.',
      bestFor: 'procesos propios o ideas que no caben en una plantilla.',
      price: 'Propuesta a la medida, sin compromiso',
      cta: 'Contar mi idea',
    },
  ] satisfies PathCard[],
}

/* ------------------------------------------------------------------ Bloques de la página blanca */

/** Textos de cada bloque (ver config/blocks.ts). `fields` nombra los campos de su editor. */
export const blocks = {
  heading: 'Secciones de su página',
  count: (shown: number, total: number) => `${shown} de ${total} secciones visibles`,
  fixed: 'Siempre visible',
  locked: (plan: string) => `Viene en el plan ${plan}`,
  upgrade: (plan: string) => `Probar con el plan ${plan}`,
  show: 'Mostrar',
  hide: 'Ocultar',
  up: (name: string) => `Subir ${name}`,
  down: (name: string) => `Bajar ${name}`,
  edit: 'Editar textos',
  done: 'Listo',
  editInStep: 'Se edita en su paso',
  goToStep: 'Ir al paso',
  reset: 'Volver al ejemplo del rubro',
  own: 'Con sus textos',
  add: 'Agregar',
  remove: (n: number) => `Quitar el elemento ${n}`,
  item: (n: number) => `Elemento ${n}`,
  limit: (n: number, max: number) => `${n}/${max}`,
  items: {
    hero: { name: 'Portada', text: 'Su frase principal, una descripción y el botón.' },
    about: {
      name: 'Nosotros',
      text: 'Su historia y tres o cuatro puntos fuertes.',
      fields: { title: 'Título', text: 'Su historia', highlights: 'Puntos fuertes' },
    },
    items: { name: 'Productos o servicios', text: 'Lo que vende, con su precio.' },
    gallery: { name: 'Galería', text: 'Fotos de su negocio con una leyenda.', fields: { caption: 'Leyenda de la foto' } },
    testimonials: {
      name: 'Opiniones',
      text: 'Lo que dicen sus clientes.',
      fields: { name: 'Nombre del cliente', text: 'Su opinión' },
    },
    faq: {
      name: 'Preguntas frecuentes',
      text: 'Las dudas que más le hacen, respondidas.',
      fields: { q: 'Pregunta', a: 'Respuesta' },
    },
    news: {
      name: 'Novedades',
      text: 'Anuncios, eventos o noticias de su negocio.',
      fields: { title: 'Título', date: 'Fecha', text: 'Detalle' },
    },
    contact: { name: 'Contacto', text: 'WhatsApp, horario, dirección y mapa.' },
  },
}

/* ------------------------------------------------------------------ Agentes de IA (membresía) */

export const agents = {
  hero: {
    eyebrow: 'Agentes de IA · membresía',
    lead: 'Asistentes que trabajan todos los días por usted: responden clientes, confirman citas, cobran, cuidan el inventario y le preparan reportes. Se suman a cualquier página o sistema.',
    badges: ['Membresía aparte, por agente', 'Funciona con su página blanca, modular o a la medida', 'Una persona revisa lo importante'],
  },
  membership: {
    title: 'Cómo funciona la membresía',
    items: [
      { title: 'Una licencia por agente', text: 'Paga cada mes solo los agentes que usa. También hay paquetes por sector con descuento.' },
      { title: 'Ejecuciones incluidas', text: 'Cada licencia trae un número de tareas al mes (respuestas, reportes, recordatorios).' },
      { title: 'Si necesita más', text: (price: string) => `Cada 100 ejecuciones extra cuestan ${price}, en cualquier agente.` },
      { title: 'Con cualquier opción', text: 'Funcionan con la página blanca, la modular o un sistema a la medida, y por WhatsApp.' },
    ],
  },
  demoBanner: {
    title: '¿Prefiere verlos trabajar antes de decidir?',
    lead: 'Pruebe diez agentes en vivo con datos de una empresa de ejemplo: atención por WhatsApp, facturas, cierre contable, rutas de reparto y más.',
    button: 'Probar los agentes en vivo',
  },
  filter: 'Sector',
  sectors: {
    todos: 'Todos',
    salud: 'Salud',
    comercio: 'Comercio',
    logistica: 'Distribución',
    turismo: 'Turismo',
    servicios: 'Servicios profesionales',
    administracion: 'Administración',
  },
  perMonth: '/ mes',
  runs: (n: string) => `${n} ejecuciones al mes`,
  count: (n: number) => (n === 1 ? '1 agente' : `${n} agentes`),
  catalogTitle: 'Agentes disponibles',
  packsTitle: 'Paquetes por sector',
  packsLead: 'Varios agentes juntos, con descuento.',
  packSeparate: (amount: string) => `Por separado: ${amount}`,
  packSave: (n: number) => `Ahorra ${n} %`,
  packIncludes: 'Incluye',
  want: 'Quiero este agente',
  wantPack: 'Quiero este paquete',
  priceNote: 'Precios de referencia en colones, IVA no incluido. Se confirman en la propuesta escrita.',
  contactMessage: (what: string) =>
    `Hola BVA, me interesa la membresía de agentes de IA: ${what}.\n\n¿Me pueden enviar una propuesta para mi negocio?`,
  responsible: {
    title: 'IA responsable',
    points: [
      'Usted decide qué puede hacer cada agente. Precios, citas, pagos y temas legales o de salud siempre pasan por una persona.',
      'Los agentes usan solo los datos de su negocio que necesitan. Nunca guardamos claves de su cuenta en el agente.',
      'La IA la procesa un proveedor fuera de Costa Rica. Lo indicamos en la política de privacidad y en los términos.',
      'Cada ejecución queda registrada: qué hizo, cuándo y cuánto consumió.',
    ],
    privacy: 'Ver política de privacidad',
    terms: 'Ver términos (sección de IA)',
  },
  items: {
    atencion: { name: 'Atención al cliente', text: 'Responde por WhatsApp e Instagram con sus precios y horarios reales, y pasa a una persona lo delicado.' },
    rag: { name: 'Asistente de preguntas frecuentes', text: 'Contesta dudas comunes (servicios, duración, precios) con la información de su negocio.' },
    citas: { name: 'Confirmación de citas', text: 'Cada tarde prepara el WhatsApp de confirmación de las citas de mañana y avisa las que no tienen teléfono.' },
    reservas: { name: 'Ocupación y reservas', text: 'Mide la ocupación, encuentra las semanas flojas y propone promociones según la temporada.' },
    ventas: { name: 'Seguimiento de prospectos', text: 'Detecta los clientes interesados que se están enfriando y redacta el seguimiento.' },
    cobros: { name: 'Gestión de cobros', text: 'Prepara recordatorios de pago amables o firmes según el atraso, y suma lo vencido.' },
    inventario: { name: 'Alertas de inventario', text: 'Calcula cuántos días le quedan a cada producto, cuánto reponer y qué está quieto.' },
    logistica: { name: 'Planificador de despachos', text: 'Arma las rutas del día por zona, según la capacidad de cada vehículo y el clima.' },
    facturas: { name: 'Lector de facturas', text: 'Lee las facturas electrónicas de proveedores que llegan al correo y revisa que cuadren.' },
    contable: { name: 'Asistente contable', text: 'Cierre del mes: ingresos, IVA, pedidos y alertas para su contador.' },
    analista: { name: 'Analista de datos', text: 'Compara meses de ventas, prospectos y citas, y le da recomendaciones con cifras.' },
    rrhh: { name: 'Recursos humanos', text: 'Aguinaldo, vacaciones y jornadas según el Código de Trabajo. En casos delicados recomienda abogado.' },
    cumplimiento: { name: 'Cumplimiento y datos', text: 'Orienta sobre la Ley 8968 para manejar datos de sus clientes, siempre con revisión legal.' },
    redes: { name: 'Redes sociales', text: 'Prepara publicaciones de temporada listas para que usted las apruebe.' },
    multimedia: { name: 'Contenido multimedia', text: 'Guiones e ideas de videos cortos y fotos para promocionar su negocio.' },
  },
  packs: {
    salud: 'Salud y citas',
    comercio: 'Comercio',
    logistica: 'Distribución y logística',
    turismo: 'Turismo',
    servicios: 'Servicios profesionales',
    administracion: 'Administración pyme',
    todo: 'Todo incluido',
  },
}

/* ------------------------------------------------------------------ Demostración de agentes */

/** Los 10 agentes de /servicios/agentes/demo, cada uno con su caso de ejemplo (config/agentDemo.ts). */
export const agentLiveDemo = {
  hero: {
    eyebrow: 'Demostración en vivo',
    lead: 'Elija un agente, pulse «Ejecutar» y véalo trabajar con los datos de una empresa de ejemplo: consulta información, revisa que las cifras cuadren y entrega algo listo para usar.',
    badges: ['La IA responde en vivo', 'Datos ficticios: ninguna empresa real', 'Una persona revisa lo importante'],
  },
  pickTitle: 'Elija un agente',
  pickLead: 'Diez agentes, cada uno con un caso real de una pyme. Puede probar los que quiera.',
  agents: {
    atencion: { name: 'Atención al cliente', tagline: 'Responde con sus precios reales y escala lo delicado' },
    facturas: { name: 'Lector de facturas', tagline: 'Lee la factura del correo y revisa que los montos cuadren' },
    contable: { name: 'Asistente contable', tagline: 'Cierra el mes: ingresos, IVA y alertas para su contador' },
    rrhh: { name: 'Recursos humanos', tagline: 'Aguinaldo, vacaciones y jornadas según el Código de Trabajo' },
    analista: { name: 'Analista de datos', tagline: 'Compara meses y le dice dónde poner la atención' },
    cumplimiento: { name: 'Cumplimiento y datos', tagline: 'Orienta sobre la Ley 8968 con revisión legal' },
    ventas: { name: 'Seguimiento de prospectos', tagline: 'Detecta a quién se le está enfriando la venta y redacta el mensaje' },
    reservas: { name: 'Ocupación y reservas', tagline: 'Encuentra las semanas flojas y propone promociones' },
    logistica: { name: 'Planificador de despachos', tagline: 'Arma las rutas del día según camiones, pesos, horarios y clima' },
    seguimiento: { name: 'Seguimiento de clientes', tagline: 'Detecta qué empresa cliente necesita atención antes de que se vaya' },
  },
  scenarios: {
    'atencion-precio': {
      title: 'Un cliente pregunta un precio por WhatsApp',
      channel: 'WhatsApp',
      request: 'Hola, buenas tardes. ¿Cuánto cuesta una limpieza dental y tienen campo esta semana? Soy Laura Mora, mi número es 8888-1234.',
    },
    'atencion-queja': {
      title: 'Un cliente molesto escribe un correo',
      channel: 'Correo',
      request: 'Es la segunda vez que me cobran el mismo tratamiento y nadie me contesta. Quiero que me devuelvan la plata.',
    },
    'facturas-correcta': {
      title: 'Llega la factura de un proveedor',
      channel: 'Correo de facturación',
      request: 'Factura electrónica de Distribuidora Sol S.A. Consecutivo 00100001010000000123, fecha 2026-12-10. 20 cajas de café molido a 4500 y 10 bolsas de azúcar a 1800. Subtotal 108000, IVA 13 % 14040, total 122040.',
    },
    'facturas-error': {
      title: 'Llega una factura con un error de montos',
      channel: 'Correo de facturación',
      request: 'Factura electrónica de Servicios Técnicos del Valle S.A. Consecutivo 00100001010000000456, fecha 2026-12-09. 2 visitas de mantenimiento a 45000. Subtotal 90000, IVA 13 % 11700, total 103700.',
    },
    'contable-cierre': {
      title: 'Cierre del mes antes de declarar el IVA',
      channel: 'Pregunta de la gerencia',
      request: '¿Cómo cerramos el mes y qué debo revisar antes de declarar el IVA?',
    },
    'rrhh-aguinaldo': {
      title: 'Una duda de aguinaldo',
      channel: 'Consulta de la administración',
      request: 'Una colaboradora entró a trabajar el 1 de marzo con un salario de 650 000 colones al mes. ¿Cómo calculo su aguinaldo de este año?',
    },
    'analista-mes': {
      title: 'La gerencia pregunta cómo va el negocio',
      channel: 'Pregunta de la gerencia',
      request: '¿Cómo nos fue este mes comparado con el anterior y dónde debería poner la atención?',
    },
    'cumplimiento-pacientes': {
      title: 'Datos de pacientes que llegan por WhatsApp',
      channel: 'Consulta de la clínica',
      request: 'Vamos a guardar datos de pacientes que nos escriben por WhatsApp. ¿Qué debemos revisar para cumplir con la ley de protección de datos?',
    },
    'ventas-seguimiento': {
      title: 'Revisión semanal de prospectos',
      channel: 'Tarea automática de cada semana',
      request: 'Revise los prospectos que llevan 7 días o más sin movimiento, dígame a quién llamar primero y redacte el mensaje.',
    },
    'reservas-ocupacion': {
      title: 'Cómo se verá el próximo mes',
      channel: 'Tarea automática de cada semana',
      request: 'Revise la ocupación de los próximos 30 días en La Fortuna y proponga cómo llenar los huecos.',
    },
    'logistica-rutas': {
      title: 'Las rutas de mañana',
      channel: 'Tarea automática de cada tarde',
      request: 'Mañana hay 7 entregas, 3 camiones disponibles, uno en mantenimiento y lluvia en el pronóstico. ¿Cómo se reparten?',
    },
    'seguimiento-clientes': {
      title: 'Cómo está cada cliente de BVA',
      channel: 'Panel interno de BVA',
      request: 'Resuma la salud de cada empresa cliente de los últimos 30 días y dígame a quién hay que llamar.',
    },
  },
  stage: {
    company: 'Empresa de ejemplo',
    request: 'Lo que llega',
    agentWorks: 'El agente trabaja',
    scenarioLabel: 'Caso',
    mode: 'Cómo ejecutarlo',
    modeLive: 'IA en vivo',
    modeLiveHint: 'La IA decide qué consultar y escribe el resultado ahora mismo.',
    modeSample: 'Datos de prueba',
    modeSampleHint: 'Un resultado de ejemplo ya guardado. Útil si no hay conexión.',
    liveUnavailable: 'La IA en vivo no está disponible en este momento: se usan los datos de prueba.',
    run: 'Ejecutar el agente',
    running: 'Trabajando…',
    again: 'Ejecutarlo de nuevo',
    retryLive: 'Reintentar en vivo',
    waitingLive: 'La IA está consultando los datos y razonando. Puede tardar unos segundos.',
  },
  steps: {
    read: 'Recibe la solicitud',
    thinking: 'Consulta los datos y razona',
    verify: 'Revisa en código que lo entregado cuadre con los datos',
    deliver: 'Entrega el resultado',
  },
  tools: {
    buscar_catalogo: 'Consulta el catálogo y los precios de la empresa',
    registrar_prospecto: 'Registra a la persona como prospecto',
    tipo_cambio: 'Consulta el tipo de cambio del dólar',
    resumen_ventas: 'Suma las ventas del periodo',
    resumen_citas: 'Revisa las citas del periodo',
    embudo_prospectos: 'Revisa el embudo de prospectos',
    listar_personal: 'Consulta el personal de la empresa',
    resumen_bitacora: 'Revisa la bitácora de uso de los agentes',
    prospectos_estancados: 'Busca los prospectos sin movimiento',
    ocupacion: 'Mide la ocupación de cada propiedad',
    clima: 'Consulta el pronóstico del tiempo',
    despachos_del_dia: 'Lee los despachos del día',
    flota: 'Revisa camiones y conductores disponibles',
    estado_clientes: 'Revisa el uso y la renovación de cada cliente',
  } as Record<string, string>,
  result: {
    title: 'Resultado',
    okBadge: 'Listo para usar',
    reviewBadge: 'Pasa a revisión de una persona',
    reviewNote: 'Un agente nunca decide solo lo delicado: este resultado queda en «revisar» hasta que alguien lo apruebe.',
    liveBadge: 'Generado en vivo por la IA',
    sampleBadge: 'Resultado de ejemplo (datos de prueba)',
    seconds: (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`,
    tokens: (n: number) => `${n.toLocaleString('es-CR')} tokens`,
    technical: 'Ver datos técnicos',
    hideTechnical: 'Ocultar datos técnicos',
    unreadable: 'La IA entregó el resultado en un formato que esta vista no sabe dibujar. Estos son los datos tal cual:',
  },
  notices: {
    failed: 'No pudimos conectar con la IA en este momento. Le mostramos un resultado de ejemplo con datos de prueba.',
    busy: 'Hay muchas demostraciones en curso. Le mostramos un resultado de ejemplo con datos de prueba.',
    limit: 'La demostración en vivo llegó a su límite por ahora. Le mostramos un resultado de ejemplo con datos de prueba.',
    off: 'La demostración en vivo no está disponible. Le mostramos un resultado de ejemplo con datos de prueba.',
  },
  view: {
    client: 'Cliente',
    company: 'Empresa',
    intent: 'Intención detectada',
    intents: { consulta: 'Consulta', cita: 'Cita', compra: 'Compra', queja: 'Queja', otro: 'Otro' } as Record<string, string>,
    escalated: (reason: string) => `Escalado a una persona: ${reason}`,
    leadSaved: (id: string) => `Registrado como prospecto n.º ${id} en el CRM`,
    invoice: 'Datos de la factura',
    supplier: 'Proveedor',
    taxId: 'Cédula jurídica',
    number: 'Consecutivo',
    date: 'Fecha',
    currency: 'Moneda',
    key: 'Clave de Hacienda',
    lines: 'Detalle',
    lineHead: ['Descripción', 'Cantidad', 'Precio', 'Total'],
    subtotal: 'Subtotal',
    tax: 'IVA',
    total: 'Total',
    notInvoice: 'El texto no parece una factura electrónica.',
    amountsMatch: (total: string) => `Los montos cuadran: subtotal más IVA dan ${total}.`,
    amountsDiffer: (expected: string, declared: string) => `Los montos NO cuadran: subtotal más IVA suman ${expected}, pero la factura declara ${declared}.`,
    notes: 'Observaciones del agente',
    summary: 'Resumen',
    income: 'Ventas cobradas',
    taxes: 'IVA cobrado',
    orders: 'Pedidos',
    alerts: 'Para revisar',
    recommendations: 'Recomendaciones',
    answer: 'Respuesta',
    articles: 'Base legal citada',
    actions: 'Acciones sugeridas',
    lawyer: 'La consulta necesita un abogado laboral antes de aplicarse.',
    metrics: 'Cifras calculadas desde los datos',
    findings: 'Hallazgos',
    risks: 'Riesgos detectados',
    levels: { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' } as Record<string, string>,
    references: 'Referencias',
    legalReview: 'Por tratarse de datos sensibles, requiere revisión legal.',
    followUps: 'A quién darle seguimiento',
    priorities: { alta: 'Prioridad alta', media: 'Prioridad media', baja: 'Prioridad baja' } as Record<string, string>,
    nextStep: 'Siguiente paso',
    message: 'Mensaje listo para enviar',
    occupancy: 'Ocupación por propiedad',
    gaps: 'Huecos',
    promotions: 'Promociones propuestas',
    audience: 'Dirigida a',
    routes: 'Rutas del día',
    route: (n: number, plate: string) => `Ruta ${n} · camión ${plate}`,
    routeLoad: (driver: string, kg: string) => `${driver} · ${kg} kg`,
    unassigned: 'Sin asignar',
    clients: 'Estado de cada cliente',
    nights: (booked: number, total: number) => `${booked} de ${total} noches`,
  },
  cta: { back: 'Ver precios y paquetes de los agentes' },
}

/* ------------------------------------------------------------------ Galería de ejemplos */

export const gallery = {
  eyebrow: 'Ejemplos',
  lead: 'Páginas reales hechas con nuestras plantillas, en vivo: tóquelas, ábralas en grande y, si le gusta una, empiece desde ahí con su marca.',
  heroBadges: ['Páginas en vivo, no capturas', 'Véalas en computadora y celular', 'Empiece desde cualquiera'],
  kinds: { todos: 'Todos', blanca: 'Página blanca', modular: 'Página modular' },
  kindHint: {
    blanca: 'Un estándar probado: usted cambia marca, textos y fotos.',
    modular: 'Sitio y panel con los módulos que elija.',
  },
  kindFilter: 'Tipo de página',
  templateFilter: 'Rubro',
  allTemplates: 'Todos los rubros',
  layout: (name: string) => `Diseño ${name.toLowerCase()}`,
  modules: (names: string) => `Módulos: ${names}`,
  plan: (name: string) => `Plan ${name}`,
  count: (n: number) => (n === 1 ? '1 ejemplo' : `${n} ejemplos`),
  view: 'Ver en grande',
  use: 'Usar este ejemplo',
  close: 'Cerrar',
  desktop: 'Computadora',
  mobile: 'Celular',
  device: 'Ver en',
  empty: 'No hay ejemplos con esos filtros. Pruebe con otro rubro o cuéntenos su idea.',
  previewOf: (name: string) => `Vista previa de ${name}`,
  custom: {
    title: '¿No ve lo que busca?',
    text: 'Las plantillas son el punto de partida. Si su negocio necesita algo distinto, lo diseñamos con usted desde cero.',
    cta: 'Construyamos su idea',
  },
}

/** Franja de «estamos para servirle»: todas las formas de hablar con BVA. */
export const reachUs = {
  eyebrow: 'Estamos para servirle',
  title: 'Hable con una persona, cuando quiera',
  lead: 'Le ayudamos a elegir, resolvemos sus dudas y le acompañamos después de publicar. Escoja cómo prefiere hablar con nosotros.',
  whatsapp: { title: 'WhatsApp', text: 'La forma más rápida. Respondemos en horario laboral.', cta: 'Escribir por WhatsApp' },
  form: { title: 'Formulario', text: `Cuéntenos su caso y le enviamos una propuesta en ${RESPONSE_TIME}.`, cta: 'Ir al formulario' },
  email: { title: 'Correo', text: 'Para enviarnos documentos o detalles largos.' },
  tracking: { title: '¿Ya nos escribió?', text: 'Vea en qué va su solicitud con su código.', cta: 'Ver mi solicitud' },
  whatsappMessage: 'Hola BVA, quiero información sobre sus servicios.',
}

/* ------------------------------------------------------------------ Asistente: Construyamos su idea */

/** Una opción de respuesta del asistente de ideas. */
export type IdeaOption = { id: string; label: string; hint?: string }

export const customIdea = {
  hero: {
    eyebrow: 'Solución a la medida',
    title: 'Construyamos su idea',
    lead: 'Cuéntenos en cinco pasos qué quiere resolver. No necesita saber de tecnología: nosotros lo traducimos a una solución y le enviamos una propuesta.',
    badges: ['Sin compromiso', 'Cinco preguntas simples', `Propuesta escrita en ${RESPONSE_TIME}`],
  },
  guide: {
    progress: (current: number, total: number) => `Paso ${current} de ${total}`,
    back: 'Atrás',
    next: 'Siguiente',
    restart: 'Empezar de nuevo',
    saved: 'Su idea se guarda en este navegador.',
    stepsNav: 'Pasos de su idea',
  },
  steps: [
    {
      id: 'tipo',
      short: 'Qué necesita',
      title: '¿Qué le gustaría tener?',
      help: 'Marque todo lo que se parezca a su idea. Si no está seguro, elija «Aún no lo sé».',
      tip: 'No se preocupe por el nombre técnico: con lo que marque ya entendemos la idea.',
    },
    {
      id: 'problema',
      short: 'El problema',
      title: '¿Qué quiere resolver?',
      help: 'Cuéntelo con sus palabras, como se lo contaría a un amigo. Y díganos cómo lo hace hoy.',
      tip: 'Un buen ejemplo: «Anoto los pedidos en un cuaderno y se me pierden; quiero verlos en el celular».',
    },
    {
      id: 'personas',
      short: 'Quién lo usa',
      title: '¿Quién lo va a usar?',
      help: 'Así sabemos si necesita cuentas para su equipo, para sus clientes o para ambos.',
      tip: 'Si sus clientes lo usan, pensamos en que sea muy fácil desde el celular.',
    },
    {
      id: 'plan',
      short: 'Plazo y presupuesto',
      title: '¿Para cuándo y con qué presupuesto?',
      help: 'Es solo una referencia para proponerle algo realista. Puede elegir «Aún no lo sé».',
      tip: 'Muchas ideas se pueden hacer por etapas: empezar con lo esencial y crecer después.',
    },
    {
      id: 'resumen',
      short: 'Enviar',
      title: 'Revise su idea y envíela',
      help: 'Así entendimos su idea. Si todo está bien, envíela y le contactamos con una propuesta.',
      tip: 'Enviar su idea no tiene costo ni lo compromete a nada.',
    },
  ],
  kinds: [
    { id: 'sistema', label: 'Un sistema para mi negocio', hint: 'Inventario, pedidos, citas, clientes, reportes' },
    { id: 'app', label: 'Una aplicación para celular', hint: 'Para mis clientes o mi equipo' },
    { id: 'plataforma', label: 'Una plataforma para mis clientes', hint: 'Que se registren, compren o reserven' },
    { id: 'automatizar', label: 'Automatizar tareas', hint: 'Recordatorios, cotizaciones, facturas' },
    { id: 'ia', label: 'Un asistente con IA', hint: 'Que responda o atienda por mí' },
    { id: 'integrar', label: 'Conectar mis programas', hint: 'WhatsApp, correo, Excel, facturación' },
    { id: 'web', label: 'Solo una página para mostrar mi negocio', hint: 'Presencia en internet' },
    { id: 'nose', label: 'Aún no lo sé', hint: 'Le ayudamos a definirlo' },
  ] satisfies IdeaOption[],
  today: [
    { id: 'mano', label: 'A mano o en cuaderno' },
    { id: 'excel', label: 'En Excel u hojas de cálculo' },
    { id: 'whatsapp', label: 'Por WhatsApp' },
    { id: 'sistema', label: 'Con otro sistema que no me sirve' },
    { id: 'nada', label: 'Todavía no lo hago' },
  ] satisfies IdeaOption[],
  users: [
    { id: 'yo', label: 'Solo yo' },
    { id: 'equipo', label: 'Mi equipo' },
    { id: 'clientes', label: 'Mis clientes' },
    { id: 'proveedores', label: 'Proveedores o socios' },
  ] satisfies IdeaOption[],
  sizes: [
    { id: 'pocos', label: '1 a 5 personas' },
    { id: 'medio', label: '6 a 20 personas' },
    { id: 'muchos', label: '21 a 100 personas' },
    { id: 'masivo', label: 'Más de 100' },
  ] satisfies IdeaOption[],
  timelines: [
    { id: 'urgente', label: 'Lo antes posible' },
    { id: 'mes', label: 'En 1 a 3 meses' },
    { id: 'flexible', label: 'Sin prisa' },
    { id: 'nose', label: 'Aún no lo sé' },
  ] satisfies IdeaOption[],
  budgets: [
    { id: 'bajo', label: 'Menos de ₡500 000' },
    { id: 'medio', label: '₡500 000 a ₡2 000 000' },
    { id: 'alto', label: 'Más de ₡2 000 000' },
    { id: 'mensual', label: 'Prefiero una mensualidad' },
    { id: 'nose', label: 'Aún no lo sé' },
  ] satisfies IdeaOption[],
  fields: {
    problem: 'Su idea o problema, con sus palabras',
    problemPlaceholder: 'Ej.: Tengo una ferretería y quiero que mis clientes vean si hay un producto antes de venir.',
    today: '¿Cómo lo hace hoy?',
    users: '¿Quiénes lo van a usar?',
    size: '¿Cuántas personas, más o menos?',
    timeline: '¿Para cuándo lo necesita?',
    budget: '¿Con qué presupuesto cuenta?',
    business: 'Nombre de su negocio (opcional)',
  },
  errors: {
    kinds: 'Marque al menos una opción (o «Aún no lo sé»).',
    problem: 'Cuéntenos su idea en al menos 15 caracteres.',
    users: 'Elija quién lo va a usar.',
    plan: 'Elija un plazo y un presupuesto (puede ser «Aún no lo sé»).',
  },
  brief: {
    title: 'Su idea en una hoja',
    empty: 'Aquí se arma el resumen de su idea mientras responde.',
    kinds: 'Quiere',
    problem: 'Para resolver',
    today: 'Hoy lo hace',
    users: 'Lo usarán',
    plan: 'Plazo y presupuesto',
    pending: 'Pendiente',
  },
  suggestion: {
    blanca: {
      title: 'Quizá le basta una página blanca',
      text: 'Para mostrar su negocio y recibir clientes, la página blanca lo resuelve más rápido y por menos. Igual puede enviarnos su idea.',
      cta: 'Ver la página blanca',
    },
    modular: {
      title: 'La página modular ya hace parte de esto',
      text: 'Citas, reservas, tienda, clientes, promociones y agentes de IA ya existen como módulos. Podemos empezar con ellos y construir solo lo que falte.',
      cta: 'Ver la página modular',
    },
    medida: {
      title: 'Esto es para una solución a la medida',
      text: 'Su idea necesita algo propio. Le enviaremos una propuesta con las etapas, el plazo y el precio.',
    },
  },
  summary: {
    send: 'Enviar mi idea',
    edit: 'Cambiar algo',
    contactMessage: (summary: string) =>
      `Hola BVA, quiero construir una solución a la medida.\n\n${summary}\n\n¿Me pueden enviar una propuesta?`,
  },
  tour: [
    {
      target: 'pasos',
      title: 'Cinco preguntas simples',
      text: 'Aquí ve en qué paso va. Puede volver a cualquiera para cambiar su respuesta.',
    },
    {
      target: 'paso',
      title: 'Responda con sus palabras',
      text: 'Marque opciones o escriba como le salga. No hay respuestas incorrectas.',
    },
    {
      target: 'vista',
      title: 'Su idea, en una hoja',
      text: 'Mientras responde, armamos el resumen que recibiremos. Si algo más simple resuelve su idea, se lo sugerimos aquí.',
    },
    {
      target: 'acciones',
      title: 'Al final, envíela',
      text: 'En el último paso revisa todo y nos la envía. Le damos un código para seguir su solicitud.',
    },
  ] satisfies TourStep[],
}

/** Módulos operativos del panel de empresas: clientes, agenda, reservas, ventas, cobros, logística y plan. */
export const crm = {
  tabs: { clientes: 'Clientes', agenda: 'Agenda', reservas: 'Reservas', ventas: 'Ventas e inventario', cobros: 'Cobros', logistica: 'Logística', redes: 'Redes sociales', plan: 'Facturación' },
  sections: 'Apartados',
  search: 'Buscar',
  status: 'Estado',
  all: 'Todos',
  from: 'Desde',
  to: 'Hasta',
  exportCsv: 'Exportar CSV',
  exporting: 'Exportando…',
  exportFailed: 'No se pudo exportar.',
  save: 'Guardar',
  saving: 'Guardando…',
  cancel: 'Cancelar',
  close: 'Cerrar',
  confirm: 'Sí, continuar',
  saved: 'Cambios guardados.',
  failed: 'No se pudo completar. Revise los datos e inténtelo de nuevo.',
  required: (label: string) => `Complete el campo «${label}».`,
  choose: 'Elija una opción',
  none: 'Ninguno',
  yes: 'Sí',
  no: 'No',
  loading: 'Cargando…',
  empty: 'Sin registros.',
  count: (n: number) => (n === 1 ? '1 registro' : `${n} registros`),
  prev: 'Anterior',
  next: 'Siguiente',
  page: (p: number, total: number) => `Página ${p} de ${total}`,
  readOnly: 'Su rol es de solo lectura: los datos personales de sus clientes no se muestran.',
  customerField: {
    label: 'Cliente',
    search: 'Buscar cliente por nombre, correo o teléfono',
    new: '+ Cliente nuevo',
    name: 'Nombre del cliente',
    email: 'Correo (opcional)',
    phone: 'Teléfono (opcional)',
  },
  lines: { label: 'Productos', product: 'Producto', quantity: 'Cantidad', add: '+ Agregar producto', remove: 'Quitar', stock: (n: number) => `quedan ${n}` },
  /** Estados en femenino (citas, reservas y cuentas por cobrar). */
  feminineValues: { cancelled: 'Anulada', paid: 'Pagada' } as Record<string, string>,
  values: {
    active: 'Activo', inactive: 'Inactivo', low: 'Stock bajo',
    new: 'Nuevo', contacted: 'Contactado', qualified: 'Calificado', won: 'Ganado', lost: 'Perdido',
    scheduled: 'Programada', confirmed: 'Confirmada', completed: 'Completada', cancelled: 'Anulado', no_show: 'No asistió',
    pending: 'Pendiente', checked_in: 'En estadía', checked_out: 'Finalizada',
    paid: 'Pagado', shipped: 'Enviado', delivered: 'Entregado', refunded: 'Reembolsado',
    open: 'Abierta', partial: 'Con abonos', overdue: 'Vencida',
    available: 'Disponible', in_route: 'En ruta', maintenance: 'En taller', on_duty: 'En turno', off: 'Libre',
    assigned: 'Asignado', failed: 'No entregado',
    web: 'Sitio web', whatsapp: 'WhatsApp', referral: 'Recomendación', walk_in: 'En persona', facebook: 'Facebook', instagram: 'Instagram', other: 'Otro',
    direct: 'Directa', booking: 'Booking', airbnb: 'Airbnb',
    room: 'Habitación', cabin: 'Cabina', villa: 'Villa', apartment: 'Apartamento', tour: 'Tour',
    sinpe: 'SINPE Móvil', card: 'Tarjeta', cash: 'Efectivo', transfer: 'Transferencia',
    purchase: 'Compra o entrada', sale: 'Venta', return: 'Devolución', adjustment: 'Ajuste', damage: 'Daño o pérdida',
    starter: 'Inicial', growth: 'Crecimiento', pro: 'Profesional',
    trialing: 'En prueba', past_due: 'Pago atrasado', monthly: 'Mensual', yearly: 'Anual',
    draft: 'Borrador', in_review: 'En revisión', approved: 'Aprobada', rejected: 'Rechazada', tiktok: 'TikTok', linkedin: 'LinkedIn',
  } as Record<string, string>,
  fields: {
    fullName: 'Nombre completo', name: 'Nombre', email: 'Correo', phone: 'Teléfono', source: 'Origen', notes: 'Notas', isActive: 'Activo',
    status: 'Estado', estimatedValue: 'Valor estimado (₡)', durationMin: 'Duración (minutos)', price: 'Precio (₡)', specialty: 'Especialidad',
    description: 'Descripción', serviceId: 'Servicio', staffId: 'Profesional', startsAt: 'Fecha y hora', propertyId: 'Propiedad',
    checkIn: 'Llegada', checkOut: 'Salida', guests: 'Huéspedes', channel: 'Canal', type: 'Tipo', capacity: 'Capacidad (personas)',
    basePrice: 'Precio por noche (₡)', address: 'Dirección', sku: 'SKU (código)', stock: 'Existencia inicial', taxRate: 'IVA',
    paymentMethod: 'Forma de pago', changeQty: 'Cantidad (negativa si sale)', reason: 'Motivo', note: 'Nota', number: 'Número de factura',
    issuedAt: 'Fecha de emisión', dueDate: 'Fecha de vencimiento', amount: 'Monto (₡)', payment: 'Monto del abono (₡)', plate: 'Placa',
    capacityKg: 'Capacidad (kg)', licenseExpiresAt: 'Vence la licencia', reference: 'Referencia', destination: 'Destino', zone: 'Zona',
    scheduledFor: 'Entrega programada', weightKg: 'Peso (kg)', vehicleId: 'Vehículo', driverId: 'Conductor',
    network: 'Red social', postTitle: 'Título', postBody: 'Texto de la publicación', mediaUrl: 'Imagen o video (dirección https)',
    publishAt: 'Programar para (opcional)', reviewNote: 'Nota para quien la redactó',
  },
  actions: {
    edit: 'Editar', detail: 'Ver ficha', lines: 'Ver detalle', movements: 'Movimientos', deactivate: 'Desactivar', delete: 'Eliminar',
    convert: 'Pasar a cliente', confirmIt: 'Confirmar', complete: 'Completada', noShow: 'No asistió', reschedule: 'Reprogramar',
    cancelIt: 'Anular', checkIn: 'Registrar llegada', checkOut: 'Registrar salida', stock: 'Mover inventario', pay: 'Marcar pagado',
    ship: 'Marcar enviado', deliver: 'Marcar entregado', refund: 'Reembolsar', payment: 'Registrar abono', depart: 'Salir a ruta',
    failed: 'No se entregó', retry: 'Reprogramar entrega', changeStatus: 'Cambiar estado',
    submit: 'Enviar a aprobación', approve: 'Aprobar y programar', reject: 'Rechazar',
  },
  confirms: {
    deactivate: '¿Desactivar este cliente? Su historial se conserva.',
    delete: '¿Eliminar este prospecto? No se puede deshacer.',
    cancel: '¿Anular este registro?',
    refund: '¿Reembolsar el pedido? Los productos vuelven al inventario.',
    cancelOrder: '¿Anular el pedido? Los productos vuelven al inventario.',
    deletePost: '¿Eliminar esta publicación? No se puede deshacer.',
  },
  resources: {
    wahaRules: { title: 'WhatsApp: respuestas fijas', add: 'Agregar respuesta fija', lead: 'Configure las respuestas de WhatsApp de su empresa.', empty: 'Agregue una palabra o frase clave y su respuesta. Se aplica antes de la IA y no consume ejecuciones.' },
    customers: { title: 'Clientes', lead: 'Las personas que ya le compran o reservan.', add: 'Nuevo cliente', empty: 'Aún no hay clientes. Agregue el primero o conviértalo desde una solicitud.' },
    leads: { title: 'Prospectos', lead: 'Oportunidades de venta y en qué paso van.', add: 'Nuevo prospecto', empty: 'No hay prospectos con estos filtros.' },
    appointments: { title: 'Citas', lead: 'Sin fechas se muestran los próximos 7 días.', add: 'Nueva cita', empty: 'No hay citas en estas fechas.' },
    services: { title: 'Servicios', lead: 'Lo que ofrece, cuánto dura y cuánto cuesta.', add: 'Nuevo servicio', empty: 'Agregue sus servicios para poder agendar.' },
    staff: { title: 'Profesionales', lead: 'Quienes atienden las citas.', add: 'Nuevo profesional', empty: 'Agregue a quienes atienden.' },
    bookings: { title: 'Reservas', lead: 'Estadías por fecha de llegada.', add: 'Nueva reserva', empty: 'No hay reservas con estos filtros.' },
    properties: { title: 'Propiedades', lead: 'Habitaciones, cabinas o tours que se reservan.', add: 'Nueva propiedad', empty: 'Agregue su primera propiedad.' },
    orders: { title: 'Pedidos', lead: 'El total se calcula con los precios del catálogo y descuenta inventario.', add: 'Nuevo pedido', empty: 'No hay pedidos con estos filtros.' },
    products: { title: 'Productos', lead: 'Catálogo y existencias.', add: 'Nuevo producto', empty: 'No hay productos con estos filtros.' },
    receivables: { title: 'Cuentas por cobrar', lead: 'Facturas pendientes y sus abonos.', add: 'Nueva cuenta', empty: 'No hay cuentas con estos filtros.' },
    dispatches: { title: 'Despachos', lead: 'Entregas programadas y su estado.', add: 'Nuevo despacho', empty: 'No hay despachos con estos filtros.' },
    vehicles: { title: 'Camiones', lead: 'Vehículos de reparto.', add: 'Nuevo vehículo', empty: 'Agregue su primer vehículo.' },
    drivers: { title: 'Conductores', lead: 'Quienes entregan.', add: 'Nuevo conductor', empty: 'Agregue su primer conductor.' },
    socialPosts: {
      title: 'Publicaciones',
      lead: 'Borradores y calendario: filtre por fechas para ver lo programado. BVA no publica por usted en la red social.',
      add: 'Nuevo borrador', empty: 'No hay publicaciones con estos filtros.',
    },
  },
  row: {
    value: (v: string) => `Valor estimado: ${v}`,
    duration: (min: number) => `${min} minutos`,
    guests: (n: number) => (n === 1 ? '1 huésped' : `${n} huéspedes`),
    nights: (n: number) => (n === 1 ? '1 noche' : `${n} noches`),
    capacity: (n: number) => `Hasta ${n} personas`,
    perNight: (v: string) => `${v} por noche`,
    stock: (n: number) => `Existencia: ${n}`,
    balance: (v: string) => `Saldo: ${v}`,
    due: (d: string) => `Vence el ${d}`,
    kg: (n: number) => `${n} kg`,
    license: (d: string) => `Licencia hasta el ${d}`,
    scheduled: (d: string) => `Programada: ${d}`,
    reviewNote: (note: string) => `Nota: ${note}`,
  },
  detail: {
    contact: 'Datos', leads: 'Prospectos', appointments: 'Citas', bookings: 'Reservas', orders: 'Pedidos', receivables: 'Cobros',
    lines: 'Líneas del pedido', movements: 'Movimientos de inventario', noHistory: 'Todavía no hay historial.',
  },
  funnel: { title: 'Embudo de ventas', count: (n: number) => (n === 1 ? '1 prospecto' : `${n} prospectos`) },
  lowStock: { title: (n: number) => (n === 1 ? '1 producto con poca existencia' : `${n} productos con poca existencia`), item: (name: string, n: number) => `${name}: ${n}` },
  availability: {
    title: 'Disponibilidad', lead: 'Elija llegada y salida para ver qué está libre.', search: 'Consultar', free: 'Libre', busy: 'Ocupada',
    empty: 'No hay propiedades activas.', occupancy: (rate: string) => `Ocupación de los próximos 30 días: ${rate}`,
  },
  plan: {
    title: 'Plan y facturación', lead: 'Su suscripción con BVA. Para cambiar de plan, escríbanos.', empty: 'Todavía no hay una suscripción registrada.',
    plan: 'Plan', price: 'Precio', cycle: 'Cobro', period: 'Periodo actual', history: 'Periodos anteriores', change: 'Pedir un cambio de plan',
    changeMessage: (company: string) => `Hola BVA, soy de ${company} y quiero cambiar mi plan.`,
    payments: 'Pagos registrados', noPayments: 'Todavía no hay pagos registrados.',
    paymentStatuses: { pending: 'Pendiente', paid: 'Recibido', rejected: 'Rechazado' } as Record<string, string>,
  },
  stats: {
    title: 'Indicadores', weeks: 'Solicitudes por semana (últimas 8)', week: (d: string, n: number) => `Semana del ${d}: ${n}`,
    customers: 'Clientes activos', openLeads: 'Prospectos abiertos', newRequests: 'Solicitudes nuevas', today: 'Citas de hoy',
    nextWeek: 'Citas en 7 días', occupancy: 'Ocupación a 30 días', arrivals: 'Llegadas de hoy', monthSales: 'Ventas del mes',
    monthOrders: 'Pedidos del mes', lowStock: 'Productos con poco stock', overdue: 'Cobros vencidos', overdueBalance: 'Saldo vencido',
    dispatches: 'Despachos de hoy',
    whatsappToAttend: 'WhatsApp por atender',
    chartsTitle: 'Cómo va su negocio',
    chartsLead: 'Pase el cursor (o use las flechas) sobre una gráfica para ver la cifra de cada día.',
    day: 'Día',
    visits: 'Visitas a su página (30 días)',
    visitsName: 'Visitas',
    noVisits: 'Todavía no hay visitas registradas en su página.',
    sales: 'Ventas cobradas por día (30 días)',
    salesName: 'Ventas',
    noSales: 'Sin ventas cobradas en los últimos 30 días.',
    agenda: 'Citas de los próximos 14 días',
    agendaName: 'Citas',
    noAgenda: 'No hay citas en los próximos 14 días.',
    requestsByStatus: 'Solicitudes por estado',
    noRequests: 'Todavía no hay solicitudes.',
    leadsByStatus: 'Prospectos por estado',
    noLeads: 'Todavía no hay prospectos.',
    ordersByStatus: 'Pedidos por estado (30 días)',
    noOrders: 'Sin pedidos en los últimos 30 días.',
    appointmentsByStatus: 'Cómo terminaron las citas (30 días)',
    noAppointments: 'Sin citas en los últimos 30 días.',
    requestsUnit: 'solicitudes',
    leadsUnit: 'prospectos',
    ordersUnit: 'pedidos',
    appointmentsUnit: 'citas',
  },
  requests: { toCustomer: 'Pasar a cliente', toLead: 'Pasar a prospecto', doneCustomer: 'Ya está en sus clientes.', doneLead: 'Ya está en sus prospectos.' },
}

/* ------------------------------------------------------------------ Cuenta: registro, contraseña, perfil y equipo */

export const account = {
  links: {
    forgot: '¿Olvidó su contraseña?',
    register: 'Crear cuenta',
    backToLogin: 'Volver a iniciar sesión',
    askAgain: 'Pedir un enlace nuevo',
  },
  errors: {
    network: 'No se pudo conectar con el servidor. Revise su conexión e inténtelo de nuevo.',
    tooMany: 'Demasiados intentos. Intente de nuevo en unos minutos.',
    generic: 'No se pudo completar la acción. Inténtelo de nuevo.',
    required: 'Complete todos los campos.',
    email: 'Escriba un correo válido.',
    password: 'La contraseña debe tener al menos 8 caracteres.',
    passwordLong: 'La contraseña es demasiado larga (máximo 72 caracteres sin tildes).',
    match: 'Las dos contraseñas no coinciden.',
    legal: 'Para crear la cuenta debe aceptar los términos y la política de privacidad.',
    name: 'Escriba su nombre completo.',
  },
  register: {
    meta: { title: 'Crear cuenta', description: `Registre su empresa en BVA y pruebe la plataforma gratis durante ${TRIAL_DAYS} días.` },
    eyebrow: `Prueba de ${TRIAL_DAYS} días`,
    title: 'Encienda el panel de su empresa',
    lead: 'En dos pasos queda como dueño de la cuenta. Mire cómo se enciende su panel mientras escribe.',
    steps: ['Su empresa', 'Su acceso'],
    stepOf: (step: number, total: number) => `Paso ${step} de ${total}`,
    next: 'Continuar',
    back: 'Atrás',
    companyName: 'Nombre de la empresa',
    sector: 'Sector',
    sectors: { services: 'Servicios', health: 'Salud', tourism: 'Turismo', ecommerce: 'Comercio', other: 'Otro' },
    fullName: 'Su nombre completo',
    email: 'Correo',
    password: 'Contraseña (8 caracteres o más)',
    acceptTerms: 'Acepto los términos y condiciones.',
    readTerms: 'Leer los términos',
    acceptPrivacy: 'Acepto la política de privacidad y el tratamiento de mis datos.',
    readPrivacy: 'Leer la política',
    marketing: 'Quiero recibir novedades y ofertas de BVA (opcional).',
    submit: 'Crear cuenta',
    sending: 'Creando su cuenta…',
    doneTitle: 'Su cuenta está lista',
    done: (company: string, date: string) => `Registramos ${company}. Su prueba gratuita vence el ${date}.`,
    doneHint: 'Para ingresar use su correo y la contraseña que eligió.',
    goLogin: 'Iniciar sesión',
  },
  forgot: {
    meta: { title: 'Recuperar contraseña', description: 'Pida un enlace para elegir una contraseña nueva.' },
    eyebrow: 'Acceso',
    title: 'Recuperar su contraseña',
    lead: 'Indique su correo. Le enviamos un enlace que vence en 30 minutos.',
    email: 'Correo',
    submit: 'Enviar enlace',
    sending: 'Enviando…',
    sent: 'Si los datos corresponden a una cuenta activa, le enviamos un enlace a su correo. Revise también la carpeta de correo no deseado.',
  },
  reset: {
    meta: { title: 'Nueva contraseña', description: 'Elija una contraseña nueva para su cuenta.' },
    eyebrow: 'Acceso',
    title: 'Elegir una contraseña nueva',
    lead: 'Al guardarla se cierran las sesiones abiertas de su cuenta.',
    password: 'Contraseña nueva (8 caracteres o más)',
    confirm: 'Repita la contraseña nueva',
    submit: 'Guardar contraseña',
    sending: 'Guardando…',
    done: 'Su contraseña quedó guardada. Ya puede iniciar sesión.',
    noToken: 'Este enlace está incompleto. Ábralo desde el correo que recibió o pida uno nuevo.',
  },
  profile: {
    tab: 'Mi perfil',
    title: 'Mi perfil',
    lead: 'Sus datos de acceso al panel.',
    email: 'Correo',
    role: 'Rol',
    fullName: 'Nombre completo',
    save: 'Guardar nombre',
    saving: 'Guardando…',
    saved: 'Guardamos su nombre.',
    passwordTitle: 'Cambiar contraseña',
    passwordLead: 'Al cambiarla se cierran sus sesiones en otros dispositivos.',
    current: 'Contraseña actual',
    next: 'Contraseña nueva (8 caracteres o más)',
    confirm: 'Repita la contraseña nueva',
    change: 'Cambiar contraseña',
    changed: 'Su contraseña quedó cambiada.',
    consentsTitle: 'Mis consentimientos',
    consentsLead: 'Lo que usted aceptó, con la versión del documento y la fecha.',
    noConsents: 'No hay consentimientos registrados para su cuenta.',
    documents: { terms: 'Términos y condiciones', privacy: 'Política de privacidad', marketing: 'Novedades y ofertas', cookies: 'Cookies' },
    accepted: 'Aceptado',
    rejected: 'No aceptado',
    version: (v: string) => `Versión ${v}`,
  },
  team: {
    readOnly: 'Usted tiene acceso de solo lectura: puede ver el equipo, pero no cambiarlo.',
    you: 'Usted',
    area: 'Área',
    areaHelp: 'Para el rol Agente, define qué agentes de IA puede usar.',
    noArea: 'Sin área',
    areas: {
      general: 'General',
      contabilidad: 'Contabilidad',
      marketing: 'Marketing',
      rrhh: 'Recursos humanos',
      ventas: 'Ventas',
      operaciones: 'Operaciones',
      atencion: 'Atención al cliente',
    },
    edit: 'Editar',
    close: 'Cerrar',
    editLabel: (name: string) => `Editar a ${name}`,
    name: 'Nombre completo',
    role: 'Rol',
    save: 'Guardar cambios',
    saved: 'Cambios guardados.',
    selfNote: 'No puede cambiar su propio rol ni desactivar su cuenta.',
    sendReset: 'Enviar enlace de contraseña',
    resetSent: (email: string) => `Enviamos a ${email} un enlace para elegir una contraseña nueva.`,
    disable: 'Desactivar',
    enable: 'Reactivar',
    confirmDisable: (name: string) => `¿Desactivar a ${name}? Se cierran sus sesiones y se revocan sus tokens de agente.`,
    confirmYes: 'Sí, desactivar',
    cancel: 'Cancelar',
    disabled: (name: string) => `${name} ya no puede ingresar.`,
    enabled: (name: string) => `${name} puede ingresar de nuevo.`,
  },
}

/* ------------------------------------------------------------------ Panel de super administrador con la API real */

export const sidebar = {
  sections: 'Secciones',
  group: (name: string, n: number) => `Grupo ${name}, ${n} ${n === 1 ? 'sección' : 'secciones'}`,
}

/** Textos de /admin cuando hay servidor y sesión (datos reales). La demostración usa `admin`. */
export const adminLive = {
  nav: 'Secciones del panel',
  closeNotice: 'Cerrar aviso',
  liveNotice: 'Datos reales del servidor. Cada cambio queda en la bitácora.',
  notes: {
    title: 'Seguimiento de clientes de BVA', lead: 'Notas internas por empresa. Puede crear y editar el texto; las notas no tienen estado.',
    filter: 'Filtrar por empresa', allCompanies: 'Todas las empresas', choose: 'Elija una empresa', company: 'Empresa', body: 'Nota', create: 'Crear nota', edit: 'Editar nota', save: 'Guardar nota', cancel: 'Cancelar edición', empty: 'No hay notas con ese filtro.', unknown: 'Sin nombre disponible',
  },
  legal: {
    title: 'Textos legales',
    lead: 'Cada publicación es una versión nueva. Las anteriores no se editan ni se borran, para probar qué aceptó cada persona.',
    siteWarning: 'Al publicar, esta versión reemplaza en el sitio público al texto fijo y es la que aceptan desde ese momento quienes se registran o envían un formulario. Quien tenga la página abierta con la versión anterior deberá recargarla.',
    documents: { terminos: 'Términos y condiciones', privacidad: 'Privacidad', cookies: 'Cookies' },
    current: (version: string, date: string) => `Versión vigente: ${version}, publicada el ${date}.`,
    never: 'Este documento todavía no se ha publicado.',
    version: 'Versión nueva (por ejemplo, 2026-12-03)',
    titleField: 'Título',
    body: 'Texto completo (sin formato)',
    count: (used: number, max: number) => `${used.toLocaleString('es-CR')} de ${max.toLocaleString('es-CR')} caracteres`,
    publish: 'Publicar versión',
    question: (version: string) => `¿Publicar la versión ${version}? No se podrá editar ni borrar.`,
    yes: 'Sí, publicar',
    no: 'No',
    published: 'Versión publicada.',
    history: 'Historial de versiones',
    historyHead: ['Versión', 'Título', 'Publicada'],
    errors: {
      version: 'Versión: use letras, números, punto o guion (máximo 40).',
      title: 'Escriba el título (máximo 150 caracteres).',
      body: 'Escriba el texto (máximo 40 000 caracteres).',
    },
  },
  invoices: {
    title: 'Facturas recibidas',
    lead: 'Facturas que llegan al buzón de BVA y n8n lee (XML de Hacienda o PDF). Revíselas y márquelas para llevar el control.',
    filters: { pending: 'Pendientes', reviewed: 'Revisadas', discarded: 'Descartadas', all: 'Todas' },
    statuses: { pending: 'Pendiente', reviewed: 'Revisada', discarded: 'Descartada' },
    formats: { xml: 'XML de Hacienda', pdf: 'PDF' },
    empty: 'No hay facturas con ese filtro.',
    missing: 'Sin dato',
    noIssuer: 'Emisor sin leer (PDF)',
    pdfNote: 'Del PDF solo se extrae el texto: revise los datos en el documento.',
    number: 'N.º',
    taxId: 'Cédula',
    issued: 'Emitida',
    received: 'Recibida',
    reviewedBy: (who: string, when: string) => `Marcada por ${who} · ${when}`,
    showText: 'Ver texto del PDF',
    hideText: 'Ocultar texto',
    loadingText: 'Cargando texto…',
    textError: 'No se pudo cargar el texto. Inténtelo de nuevo.',
    markReviewed: 'Marcar revisada',
    discard: 'Descartar',
    reopen: 'Volver a pendientes',
    done: { pending: 'La factura volvió a pendientes.', reviewed: 'Factura marcada como revisada.', discarded: 'Factura descartada.' },
  },
  consents: {
    title: 'Consentimientos agregados', lead: 'Totales por documento y aceptación. El resumen disponible no incluye versiones.',
    head: ['Documento', 'Aceptados', 'No aceptados', 'Total'], empty: 'No hay consentimientos registrados.',
  },
  clients: {
    title: 'Agente 16: análisis de clientes de BVA', lead: 'Ejecute el análisis interno con cifras agregadas de sus clientes.',
    head: ['Empresa', 'Riesgo', 'Motivo', 'Acción sugerida'], days: 'Días del análisis (7 a 90)', execute: 'Ejecutar análisis', busy: 'Analizando…',
    unconfigured: 'Falta configurar la IA para ejecutar este agente. Solicite la configuración a la persona administradora del servidor.',
    failed: 'No se pudo ejecutar el análisis. Inténtelo de nuevo.',
    result: 'Resultado del análisis', status: { ok: 'Completado', revisar: 'Requiere revisión', error: 'Error de ejecución' }, noOutput: 'No se recibió contenido del análisis.',
  },
  tabs: [
    { id: 'overview', label: 'Resumen', group: 'Inicio' },
    { id: 'decor', label: 'Decoración de temporada', group: 'Inicio' },
    { id: 'tenants', label: 'Empresas', group: 'Clientes' },
    { id: 'requests', label: 'Solicitudes', group: 'Clientes' },
    { id: 'support', label: 'Soporte', group: 'Clientes' },
    { id: 'mail', label: 'Correos', group: 'Clientes' },
    { id: 'notes', label: 'Seguimiento de clientes', group: 'Clientes' },
    { id: 'deletions', label: 'Bajas de cuenta', group: 'Clientes' },
    { id: 'subscriptions', label: 'Suscripciones', group: 'Cobros' },
    { id: 'payments', label: 'Pagos', group: 'Cobros' },
    { id: 'income', label: 'Ingresos', group: 'Cobros' },
    { id: 'finance', label: 'Finanzas', group: 'Cobros' },
    { id: 'invoices', label: 'Facturas recibidas', group: 'Cobros' },
    { id: 'agentSales', label: 'Venta de agentes', group: 'Agentes de IA' },
    { id: 'agentRuns', label: 'Bitácora de agentes', group: 'Agentes de IA' },
    { id: 'clients', label: 'Agente 16', group: 'Agentes de IA' },
    { id: 'campaigns', label: 'Promociones', group: 'Sistema' },
    { id: 'security', label: 'Seguridad', group: 'Sistema' },
    { id: 'audit', label: 'Bitácora', group: 'Sistema' },
    { id: 'team', label: 'Equipo y mi cuenta', group: 'Sistema' },
    { id: 'system', label: 'Estado del sistema', group: 'Sistema' },
    { id: 'settings', label: 'Configuración', group: 'Sistema' },
    { id: 'consents', label: 'Consentimientos', group: 'Sistema' },
    { id: 'legal', label: 'Textos legales', group: 'Sistema' },
  ],
  loadError: 'No se pudo cargar. Revise la conexión e inténtelo de nuevo.',
  saveError: 'No se pudo guardar. Inténtelo de nuevo.',
  saved: 'Cambios guardados.',
  retry: 'Reintentar',
  prev: 'Anterior',
  next: 'Siguiente',
  page: (p: number, total: number) => `Página ${p} de ${total}`,
  tenantStatus: { trial: 'En prueba', active: 'Activa', suspended: 'Suspendida', cancelled: 'Cancelada' },
  billing: {
    subscriptionsTitle: 'Suscripciones',
    due: 'Vencimiento',
    dueOptions: { grace: 'En días de gracia', expired: 'Vencidas' },
    subscriptionsLead: 'Plan, precio y vencimiento de cada empresa. Primero las que vencen antes.',
    subscriptionHead: ['Empresa', 'Plan', 'Precio', 'Vence', 'Estado', ''],
    noSubscriptions: 'No hay suscripciones con ese filtro.',
    newTitle: 'Nueva suscripción',
    newLead: 'Cada empresa tiene una sola suscripción sin cancelar.',
    company: 'Empresa',
    choose: 'Elija una opción',
    plan: 'Plan',
    cycle: 'Forma de cobro',
    status: 'Estado',
    all: 'Todos',
    price: 'Precio (₡)',
    start: 'Inicio del periodo',
    end: 'Fin del periodo',
    create: 'Crear suscripción',
    created: 'Suscripción creada.',
    cancel: 'Cancelar',
    reactivate: 'Reactivar',
    addPayment: 'Registrar pago',
    paymentTitle: (company: string) => `Pago de ${company}`,
    paymentLead: 'Registro manual del comprobante de SINPE Móvil o transferencia bancaria (las únicas formas de pago de BVA).',
    amount: (currency: string) => `Monto (${currency})`,
    method: 'Forma de pago',
    date: 'Fecha del pago',
    reference: 'Número de comprobante (opcional)',
    renew: 'Renovar el periodo',
    savePayment: 'Guardar pago',
    paymentSaved: 'Pago registrado.',
    close: 'Cerrar',
    paymentsTitle: 'Pagos',
    paymentsLead: 'Comprobantes registrados, del más reciente al más antiguo.',
    paymentHead: ['Empresa', 'Fecha', 'Monto', 'Forma de pago', 'Estado', ''],
    noPayments: 'No hay pagos con ese filtro.',
    confirmRenew: 'Confirmar y renovar',
    reject: 'Rechazar',
    mrr: 'Ingreso mensual recurrente',
    collected: 'Cobrado este mes',
    pendingTotal: 'Pendiente de cobro',
    activeCount: 'Suscripciones activas',
    revenueTitle: (currency: string) => `Cobrado por mes (${currency})`,
    revenueLead: 'Pagos recibidos en los últimos seis meses.',
    revenueHead: ['Mes', 'Cobrado'],
    plans: { starter: 'Inicial', growth: 'Crecimiento', pro: 'Profesional' },
    cycles: { monthly: 'Mensual', yearly: 'Anual' },
    subscriptionStatuses: { trialing: 'En prueba', active: 'Activa', past_due: 'Pago atrasado', cancelled: 'Cancelada' },
    methods: { sinpe: 'SINPE Móvil', card: 'Tarjeta', transfer: 'Transferencia', cash: 'Efectivo', other: 'Otro', paypal: 'PayPal' } as Record<string, string>,
    /** Las únicas que se pueden registrar en un pago nuevo. */
    acceptedMethods: { sinpe: 'SINPE Móvil', transfer: 'Transferencia bancaria', paypal: 'PayPal' },
    paymentStatuses: { pending: 'Pendiente', paid: 'Pagado', rejected: 'Rechazado' },
    errors: {
      tenant: 'Elija una empresa.',
      price: 'Indique el precio.',
      period: 'El fin del periodo debe ser posterior al inicio.',
      amount: 'Indique un monto mayor que cero.',
      date: 'Indique la fecha del pago.',
    },
  },
  industries: { services: 'Servicios', health: 'Salud', tourism: 'Turismo', ecommerce: 'Comercio', other: 'Otro' },
  overview: {
    title: 'Resumen general',
    tenants: 'Empresas',
    active: 'Activas',
    trial: 'En prueba',
    newRequests: 'Solicitudes nuevas',
    openRequests: 'Solicitudes abiertas',
    campaigns: 'Promociones vigentes',
    blocks: 'Bloqueos activos',
    sessions: 'Sesiones abiertas',
    failed: 'Ingresos fallidos (24 h)',
    recent: 'Movimientos recientes',
    money: 'Dinero',
    groups: { money: 'Ingresos del mes', standing: 'Cobro de las empresas', clients: 'Clientes y actividad' },
    plansMrr: 'Planes al mes (CRC)',
    agentsMrr: 'Agentes de IA al mes (CRC)',
    totalMrr: 'Ingreso recurrente total (CRC)',
    upToDate: 'Al día',
    inGrace: 'En gracia (5 días)',
    expired: 'Vencidas (página apagada)',
    agentsActive: 'Agentes activos',
    mrr: (currency: string) => `Ingreso mensual recurrente (${currency})`,
    collected: (currency: string) => `Cobrado este mes (${currency})`,
    attentionTitle: 'Por atender',
    attentionLead: 'Toque una fila para ir a la sección que la resuelve.',
    attentionNone: 'No hay nada pendiente.',
    attention: {
      pendingPayments: 'Pagos por confirmar',
      expiredSubscriptions: 'Suscripciones vencidas (sin acceso a cambios)',
      graceSubscriptions: 'Suscripciones en los días de gracia',
      newRequests: 'Solicitudes nuevas',
      pendingDeletions: 'Bajas de cuenta pendientes',
      agentOrdersInReview: 'Compras de agentes en revisión',
      activeBlocks: 'Bloqueos de seguridad activos',
      openTickets: 'Tickets de soporte por responder',
      overdueTickets: 'Tickets de soporte atrasados',
    },
    welcome: {
      greeting: { morning: 'Buenos días', afternoon: 'Buenas tardes', evening: 'Buenas noches' },
      lead: 'Esto es lo que pasa hoy en BVA. Empiece por «Por atender» y use los accesos para lo de siempre.',
      quickTitle: 'Accesos rápidos',
      quick: [
        { tab: 'tenants', label: 'Empresas', hint: 'Altas, módulos y estado' },
        { tab: 'requests', label: 'Solicitudes', hint: 'Responder en 24 a 48 horas' },
        { tab: 'payments', label: 'Registrar pago', hint: 'SINPE Móvil o transferencia' },
        { tab: 'support', label: 'Soporte', hint: 'Tickets de las empresas' },
        { tab: 'decor', label: 'Decoración', hint: 'Banderas, Navidad y más' },
      ],
    },
    donuts: {
      byStatus: 'Empresas por estado',
      standing: 'Cómo van los cobros',
      companies: 'empresas',
      plans: 'planes',
      noCompanies: 'Todavía no hay empresas clientes.',
      noPlans: 'Todavía no hay planes cobrándose.',
    },
  },
  companies: {
    title: 'Empresas',
    lead: 'Clientes de la plataforma. Abra una empresa para cambiar su estado, sus módulos y sus agentes.',
    search: 'Buscar por nombre o identificador',
    filter: 'Estado',
    all: 'Todas',
    add: 'Agregar empresa',
    view: 'Ver',
    empty: 'No hay empresas con ese filtro.',
    head: ['Empresa', 'Rubro', 'Cuenta', 'Plan', 'Vence', 'Cobro', ''],
    billing: { ok: 'Al día', grace: 'En gracia', expired: 'Vencida', pending: 'Por confirmar', none: 'Sin suscripción' },
    count: (n: number) => (n === 1 ? '1 empresa' : `${n} empresas`),
    ours: {
      eyebrow: 'Nuestra empresa',
      lead: 'Es una sola empresa con sus socios como dueños. No cuenta como cliente ni entra en las métricas.',
      partners: (n: number) => (n === 1 ? '1 socio' : `${n} socios`),
      noPartners: 'Todavía no hay socios con cuenta de dueño en BVA. Agréguelos desde la ficha, en «Usuarios», con el rol Dueño.',
      open: 'Abrir ficha de BVA',
      missing: 'BVA todavía no está registrada como empresa de plataforma. Cree la empresa «bva» (o ejecute el seed en desarrollo) para ver aquí a los socios.',
      lastLogin: (date: string) => `Entró el ${date}`,
      neverLogged: 'Aún no entra',
    },
    bulk: {
      selectAll: 'Elegir todas las de esta página',
      select: (name: string) => `Elegir ${name}`,
      selected: (n: number) => (n === 1 ? '1 empresa elegida' : `${n} empresas elegidas`),
      status: 'Cambiar estado a',
      choose: 'Elija un estado',
      reason: 'Motivo (opcional, lo ve el equipo)',
      apply: 'Aplicar',
      cancel: 'Cancelar',
      confirm: (n: number, status: string) => `¿Pasar ${n === 1 ? '1 empresa' : `${n} empresas`} a «${status}»? Las suspendidas o canceladas pierden sus sesiones de inmediato.`,
      done: (updated: number, skipped: number) =>
        `${updated === 1 ? '1 empresa actualizada' : `${updated} empresas actualizadas`}${skipped ? ` · ${skipped} sin cambios (ya tenían ese estado o es la empresa de BVA)` : ''}.`,
      mail: 'Escribirles un correo',
      clear: 'Quitar selección',
    },
    filters: {
      industry: 'Rubro',
      plan: 'Plan',
      billing: 'Cobro',
      sort: 'Ordenar',
      any: 'Todos',
      noPlan: 'Sin plan',
      billingOptions: { grace: 'En gracia', expired: 'Vencida', pending: 'Pago por confirmar' },
      sorts: { recent: 'Más recientes', oldest: 'Más antiguas', name: 'Nombre (A-Z)' },
      clear: 'Quitar filtros',
    },
    usage: (users: number, visits: number, runs: number) =>
      `${users === 1 ? '1 persona' : `${users} personas`} · ${visits === 1 ? '1 visita' : `${visits} visitas`} · ${runs} IA`,
    lastLogin: (date: string) => `Último ingreso: ${date}`,
    neverLogged: 'Nadie ha ingresado',
  },
  form: {
    title: 'Agregar empresa',
    lead: 'La empresa nace sin módulos (todo apagado). Si indica al dueño, podrá entrar con su correo y la contraseña temporal.',
    name: 'Nombre de la empresa',
    slug: 'Identificador (minúsculas, números y guiones)',
    industry: 'Rubro',
    color: 'Color de marca (#RRGGBB)',
    ownerTitle: 'Dueño de la cuenta (opcional)',
    ownerName: 'Nombre del dueño',
    ownerEmail: 'Correo del dueño',
    ownerPassword: 'Contraseña temporal (12 caracteres o más)',
    create: 'Crear empresa',
    creating: 'Creando…',
    cancel: 'Cancelar',
    created: (name: string) => `${name} quedó creada. Active sus módulos desde su detalle.`,
    errors: {
      name: 'Escriba el nombre de la empresa.',
      slug: 'Use minúsculas, números y guiones (por ejemplo, cafe-la-esquina).',
      color: 'Use el formato #RRGGBB.',
      owner: 'Para crear al dueño complete nombre, un correo válido y una contraseña de 12 caracteres o más.',
    },
  },
  detail: {
    back: 'Volver a empresas',
    sections: 'Secciones de la empresa',
    tabs: { summary: 'Resumen', general: 'General', site: 'Su página', billing: 'Cobros', agents: 'Agentes', whatsapp: 'WhatsApp', users: 'Usuarios', requests: 'Solicitudes', notes: 'Notas' },
    whatsapp: {
      title: 'Servicio de WhatsApp',
      lead: 'BVA lo activa por empresa y se cobra aparte de la mensualidad. Las respuestas con IA usan las ejecuciones del agente de atención.',
      active: 'Activo',
      inactive: 'Inactivo',
      price: 'Mensualidad sin IVA (colones)',
      savePrice: 'Guardar mensualidad',
      enable: 'Activar servicio',
      disable: 'Desactivar servicio',
      disableHelp: 'Al desactivar se desvincula el número conectado.',
      enabled: 'Servicio activado.',
      disabled: 'Servicio desactivado.',
      priceSaved: 'Mensualidad guardada.',
      failed: 'No se pudo guardar el servicio. Inténtelo de nuevo.',
    },
    since: (date: string) => `Cliente desde el ${date}`,
    status: 'Estado de la cuenta',
    statusHelp: 'Suspender o cancelar cierra al instante las sesiones de sus usuarios.',
    edit: 'Datos de la empresa',
    save: 'Guardar datos',
    saving: 'Guardando…',
    modules: 'Módulos',
    modulesLead: 'Lo que la empresa ve en su panel y en su página. Todo nace apagado.',
    statusChanged: (status: string) => `Estado cambiado a «${status}».`,
    site: {
      title: 'Así se ve su página',
      blank: 'Página blanca: sin módulos activos, con las secciones fijas de su plan.',
      modular: 'Página modular: cada módulo activo agrega su sección. Cambie los módulos y la página se actualiza.',
      kindBlank: 'Página blanca',
      kindModular: 'Página modular',
      open: 'Abrir su página pública',
      off: 'Su página está apagada: la cuenta no está activa o pasaron los 5 días de gracia sin pagar.',
    },
    reason: 'Motivo (se guarda al suspender o cancelar)',
    reasonShown: (reason: string) => `Motivo: ${reason}`,
    summary: {
      people: 'Personas activas',
      peopleHint: (invited: number, disabled: number) => `${invited} invitadas · ${disabled} desactivadas`,
      lastLogin: 'Último ingreso',
      never: 'Nunca',
      sessions: (n: number) => (n === 1 ? '1 sesión abierta' : `${n} sesiones abiertas`),
      visits: 'Visitas (30 días)',
      ai: 'Corridas de IA (30 días)',
      tokens: (n: string) => `${n} tokens de entrada`,
      paid: 'Total cobrado',
      pending: (n: number) => (n === 0 ? 'Nada por confirmar' : n === 1 ? '1 pago por confirmar' : `${n} pagos por confirmar`),
      modules: (n: number) => (n === 1 ? '1 módulo activo' : `${n} módulos activos`),
      chart: 'Visitas a su página por día',
      timeline: 'Historial de la empresa',
      timelineLead: 'Todo lo que BVA y la empresa cambiaron, del más reciente al más antiguo.',
      timelineEmpty: 'Todavía no hay movimientos.',
    },
    legal: {
      title: 'Datos legales y de contacto',
      lead: 'Para facturar y escribirle. Deje vacío lo que no tenga.',
      legalName: 'Razón social',
      legalId: 'Cédula jurídica o física',
      phone: 'Teléfono',
      billingEmail: 'Correo de facturación',
      address: 'Dirección',
    },
  },
  licenses: {
    title: 'Agentes de IA con licencia',
    lead: 'Active o termine la licencia de cada agente. La vigencia empieza al activar; terminar no borra: queda el historial.',
    moduleOff: 'La empresa no tiene el módulo «Agentes de IA» activo. Puede dar licencias, pero conviene encender también el módulo.',
    moduleNoLicenses: 'El módulo de agentes está activo, pero la empresa no tiene ningún agente con licencia: active al menos uno para que pueda usarlos.',
    months: 'Plazo al activar o renovar',
    noEnd: 'Sin vencimiento',
    monthsOption: (n: number) => (n === 1 ? '1 mes' : `${n} meses`),
    until: (date: string) => `Vigente hasta el ${date}`,
    forever: 'Vigente sin vencimiento',
    off: 'Sin licencia',
    activate: 'Activar',
    renew: 'Renovar',
    end: 'Terminar',
    count: (n: number, total: number) => `${n} de ${total} agentes con licencia`,
  },
  requests: {
    title: 'Solicitudes (CRM de BVA)',
    lead: 'Personas que escribieron o compraron desde la web de BVA o la página de un cliente.',
    filter: 'Estado',
    all: 'Todas',
    empty: 'No hay solicitudes con ese filtro.',
    statuses: { new: 'Nueva', in_progress: 'En proceso', won: 'Ganada', lost: 'Perdida', closed: 'Cerrada' },
    types: { contact: 'Contacto', purchase: 'Compra' },
    open: 'Gestionar',
    close: 'Cerrar',
    status: 'Estado de la solicitud',
    notes: 'Notas internas de BVA',
    noNotes: 'Sin notas todavía.',
    note: 'Nueva nota',
    addNote: 'Agregar nota',
    thread: 'Conversación con el cliente',
    threadHelp: 'El cliente ve estos mensajes en /seguimiento con su código. Las notas internas no las ve.',
    noMessages: 'Sin mensajes todavía.',
    fromClient: 'Cliente',
    fromBva: 'BVA',
    trackingCode: (code: string) => `Código de seguimiento: ${code}`,
    replyLabel: 'Responder al cliente',
    reply: 'Enviar respuesta',
    tenant: (id: string) => `Empresa ${id}`,
    bva: 'Web de BVA',
  },
  campaigns: {
    title: 'Promociones y campañas',
    lead: 'Se muestran en la página de cada cliente con el módulo Campañas activo y dentro de sus fechas.',
    empty: 'Todavía no hay promociones.',
    head: ['Promoción', 'Empresa', 'Descuento', 'Vigencia', 'Estado', ''],
    statuses: { draft: 'Borrador', active: 'Activa', paused: 'Pausada' },
    everyone: 'Todas las empresas',
    pause: 'Pausar',
    publish: 'Publicar',
    addTitle: 'Nueva promoción',
    kind: 'Tipo',
    kinds: { promotion: 'Promoción', campaign: 'Campaña' },
    fields: { title: 'Título', discount: 'Descuento (%)', starts: 'Desde', ends: 'Hasta', tenant: 'Empresa' },
    create: 'Crear como borrador',
    required: 'Complete el título y las dos fechas.',
    created: 'Promoción creada como borrador.',
    paused: 'Promoción pausada.',
    published: 'Promoción publicada.',
  },
  audit: {
    title: 'Bitácora de movimientos',
    lead: 'Registro permanente: no se puede editar ni borrar.',
    filter: 'Filtrar por acción (por ejemplo, tenant.)',
    head: ['Cuándo', 'Quién', 'Acción', 'Empresa', 'IP'],
    empty: 'No hay movimientos con ese filtro.',
    loginsTitle: 'Historial de ingresos',
    loginsHead: ['Cuándo', 'Cuenta', 'Resultado', 'IP'],
    noLogins: 'No hay ingresos con ese filtro.',
    ok: 'Correcto',
    failed: 'Fallido',
    allLogins: 'Todos',
    onlyFailed: 'Solo fallidos',
  },
  security: {
    blocksTitle: 'Bloqueos activos',
    blocksLead: 'Por intentos fallidos o manuales. Solo el super administrador puede liberarlos.',
    noBlocks: 'No hay bloqueos activos.',
    release: 'Liberar',
    released: 'Bloqueo liberado.',
    manualTitle: 'Bloquear una IP',
    ip: 'Dirección IP',
    reason: 'Motivo',
    block: 'Bloquear',
    required: 'Indique la IP y el motivo.',
    blocked: 'IP bloqueada.',
    sessionsTitle: 'Sesiones abiertas',
    sessionsLead: 'Personas con sesión activa en los últimos minutos.',
    noSessions: 'No hay sesiones abiertas.',
    revoke: 'Cerrar sesión',
    revoked: 'Sesión cerrada.',
    sessionKinds: { user: 'Usuario de empresa', super_admin: 'Super administrador' },
    sessionRow: (kind: string, id: string) => `${kind} n.º ${id}`,
  },
  forbidden: {
    title: 'Sin permiso para esta sección',
    text: 'Su sesión es de una empresa. El panel de super administrador es solo para el equipo de BVA.',
    toPanel: 'Ir al panel de mi empresa',
    other: 'Ingresar con otra cuenta',
  },
  finance: {
    title: 'Finanzas',
    lead: 'Recurrente mensual, bajas y cuentas por cobrar. El historial se estima con la fecha de alta y de cancelación de cada suscripción.',
    currency: 'Moneda',
    mrr: 'Recurrente mensual (MRR)',
    arr: (value: string) => `Al año: ${value}`,
    arpa: 'Promedio por empresa',
    arpaHint: 'MRR entre suscripciones que pagan',
    receivable: 'Por cobrar (vencido)',
    pending: 'Pagos por confirmar',
    pendingHint: (n: number, days: number) => (n === 0 ? 'Nada pendiente' : `${n} · el más viejo de hace ${days} días`),
    chart: 'MRR por mes (12 meses)',
    month: 'Mes',
    churnTitle: 'Altas y bajas por mes',
    churnChart: 'Empresas que entran y salen (12 meses)',
    added: 'Altas',
    cancelled: 'Bajas',
    agingChart: 'Monto por cobrar según el atraso',
    churnHead: ['Mes', 'Pagando', 'Altas', 'Bajas', 'Bajas (%)'],
    agingTitle: 'Cuentas por cobrar por antigüedad',
    agingLead: 'Días desde que venció el periodo. Los primeros 5 son de gracia: la empresa aún trabaja.',
    agingHead: ['Atraso', 'Empresas', 'Monto'],
    buckets: { '1-5': '1 a 5 días (gracia)', '6-30': '6 a 30 días', '31-60': '31 a 60 días', '61-90': '61 a 90 días', '90+': 'Más de 90 días' },
    overdueTitle: 'Las más atrasadas',
    overdueHead: ['Empresa', 'Plan', 'Días de atraso', 'Monto del periodo', ''],
    noOverdue: 'Nadie está atrasado.',
    open: 'Abrir',
  },
  system: {
    title: 'Estado del sistema',
    lead: 'Qué está configurado y responde. Nunca se muestran llaves ni contraseñas.',
    names: { database: 'Base de datos', migrations: 'Migraciones', smtp: 'Correo (SMTP)', ai: 'Agentes de IA', n8n: 'Automatización (n8n)', waha: 'WhatsApp (WAHA)' },
    states: { ok: 'Funciona', off: 'Sin configurar', error: 'Con fallas' },
    ms: (ms: number) => `${ms} ms`,
    runtime: 'Servidor',
    node: 'Node.js',
    uptime: (minutes: number) => (minutes < 60 ? `Encendido hace ${minutes} min` : `Encendido hace ${Math.round(minutes / 60)} h`),
    memory: (mb: number) => `${mb} MB de memoria`,
    environment: { production: 'Producción', development: 'Desarrollo' },
    reload: 'Volver a revisar',
    smtpTest: 'Enviarme un correo de prueba',
    smtpSent: (to: string) => `Correo de prueba enviado a ${to}. Revise su bandeja (y el spam).`,
  },
  support: {
    title: 'Soporte a empresas',
    lead: (hours: number) => `Tickets que abren las empresas desde su panel. Plazo para responder: ${hours} h desde que la empresa escribe.`,
    counts: { open: 'Por responder', pending: 'Esperando a la empresa', overdue: 'Atrasados', unassigned: 'Sin asignar', mine: 'Asignados a mí' },
    status: 'Estado',
    priority: 'Prioridad',
    assigned: 'Responsable',
    search: 'Buscar por asunto o número',
    active: 'Abiertos',
    all: 'Todos',
    anyone: 'Cualquiera',
    me: 'Asignados a mí',
    none: 'Sin asignar',
    statuses: { open: 'Por responder', pending: 'Esperando a la empresa', resolved: 'Resuelto', closed: 'Cerrado' },
    priorities: panel.support.priorities,
    categories: panel.support.categories,
    empty: 'No hay tickets con estos filtros.',
    overdue: 'Atrasado',
    due: (when: string) => `Responder antes de ${when}`,
    openTicket: (number: string) => `Abrir ticket ${number}`,
    view: 'Abrir',
    back: '← Volver a los tickets',
    company: 'Empresa',
    openCompany: 'Ver la empresa',
    requester: 'Lo abrió',
    created: 'Abierto',
    firstResponse: 'Primera respuesta',
    waiting: 'Aún sin responder',
    unassigned: 'Sin asignar',
    thread: 'Conversación',
    internalTag: 'Nota interna',
    bva: 'BVA',
    reply: 'Responder a la empresa',
    replyHelp: 'Le llega por correo a quien abrió el ticket.',
    note: 'Nota interna',
    noteHelp: 'Solo la ve el equipo de BVA.',
    kind: 'Tipo de mensaje',
    after: 'Después de enviar',
    afterOptions: { pending: 'Esperar a la empresa', resolved: 'Dar por resuelto', open: 'Dejar por responder' },
    message: 'Mensaje',
    send: 'Enviar respuesta',
    saveNote: 'Guardar nota',
    sent: 'Respuesta enviada por correo.',
    sentNoMail: 'Respuesta guardada. El correo no salió: la empresa la verá en su panel.',
    noted: 'Nota guardada.',
    saved: 'Ticket actualizado.',
    closedNote: 'El ticket está cerrado. Cambie el estado para volver a responder.',
  },
  settings: {
    title: 'Configuración',
    decorTitle: 'Decoración del sitio de BVA',
    decorLead: 'Festividades en la web de BVA (solo las páginas públicas, nunca los paneles). Cada empresa elige la suya desde su panel, en «Marca».',
    saveDecor: 'Guardar decoración',
    savedDecor: 'Decoración guardada. El sitio la muestra en unos minutos.',
    pricingTitle: 'Precios del sitio',
    pricingLead: 'Montos mensuales en colones, sin IVA. El sitio les suma el 13 % de IVA y los muestra en las páginas de precios. Las suscripciones que ya existen no cambian.',
    blank: 'Página blanca',
    modular: 'Página modular',
    modules: 'Módulos',
    blankPlans: { basica: 'Plan Básica', negocio: 'Plan Negocio', premium: 'Plan Premium' } as Record<string, string>,
    modularBase: 'Base (sitio y panel)',
    monthlyCap: 'Tope mensual',
    withIva: (amount: string) => `Con IVA: ${amount}`,
    byDefault: (amount: string) => `Por defecto: ${amount}`,
    changedBy: (who: string | null, when: string) => `Cambiado por ${who ?? 'alguien del equipo'} el ${when}.`,
    usingDefaults: 'Se usan los valores por defecto.',
    save: 'Guardar precios',
    reset: 'Volver a los precios por defecto',
    confirmReset: '¿Volver a los precios por defecto? El sitio los mostrará de inmediato.',
    savedPricing: 'Precios guardados. El sitio ya los muestra.',
    resetDone: 'Se restauraron los precios por defecto.',
    invalid: 'Revise los montos: deben ser números enteros, sin puntos ni comas.',
    ownerOnly: 'Solo una persona dueña del equipo de BVA puede cambiar esta configuración.',
    supportTitle: 'Soporte',
    supportLead: 'Plazo para responder los tickets y a quién avisar cuando entra uno nuevo.',
    hours: 'Plazo de respuesta (horas, de 1 a 168)',
    notifyEmail: 'Correo que recibe los avisos (opcional)',
    saveSupport: 'Guardar soporte',
    savedSupport: 'Ajustes de soporte guardados.',
  },
  team: {
    title: 'Equipo de BVA',
    lead: 'Quién entra al panel y qué puede hacer. Cambiar el rol o desactivar cierra sus sesiones al instante.',
    roles: { owner: 'Dueño', support: 'Soporte', finance: 'Finanzas', readonly: 'Solo lectura' },
    roleHelp: {
      owner: 'Todo, incluido el equipo y los textos legales.',
      support: 'Empresas, solicitudes, correos, promociones y seguridad.',
      finance: 'Suscripciones, pagos, licencias de agentes y facturas.',
      readonly: 'Ve todo, no cambia nada.',
    },
    head: ['Persona', 'Rol', 'Verificación en dos pasos', 'Último ingreso', 'Estado', ''],
    on2fa: 'Activa',
    off2fa: 'Sin activar',
    never: 'Nunca',
    active: 'Activo',
    inactive: 'Desactivado',
    you: '(usted)',
    role: (name: string) => `Rol de ${name}`,
    disable: 'Desactivar',
    enable: 'Reactivar',
    reset: 'Quitar 2 pasos',
    no2faWarning: (n: number) => (n === 1 ? '1 persona del equipo no tiene verificación en dos pasos.' : `${n} personas del equipo no tienen verificación en dos pasos.`),
    add: 'Agregar al equipo',
    name: 'Nombre completo',
    email: 'Correo',
    password: 'Contraseña temporal (12 caracteres o más)',
    passwordHelp: 'Désela por un medio seguro; podrá cambiarla en «Mi cuenta».',
    create: 'Agregar',
    created: (name: string) => `${name} ya puede entrar al panel.`,
    roleChanged: (name: string) => `Rol de ${name} actualizado. Debe volver a entrar.`,
    enabled: (name: string) => `${name} puede entrar de nuevo.`,
    disabled: (name: string) => `${name} quedó desactivado y sus sesiones se cerraron.`,
    reset2fa: (name: string) => `Se quitó la verificación en dos pasos de ${name}.`,
    ownerOnly: 'Solo un dueño del equipo ve y cambia esta lista.',
    mine: {
      title: 'Mi cuenta',
      lead: (role: string) => `Su rol: ${role}.`,
      twoFactor: 'Verificación en dos pasos',
      twoFactorLead: 'Además de la contraseña, pide un código de su teléfono (Google Authenticator, Microsoft Authenticator, 1Password…).',
      isOn: 'Activa: al entrar se le pide el código.',
      isOff: 'Sin activar. Recomendado para todo el equipo.',
      mandatory: 'En BVA es obligatoria: se configura con su app autenticadora la primera vez que entra. Si cambia de teléfono, pida a una persona dueña que la quite para configurarla de nuevo.',
      start: 'Activar',
      scan: 'Agregue la cuenta en su app con la llave y escriba el código que muestra.',
      key: 'Llave para escribir en la app',
      openApp: 'Abrir en la app de autenticación (desde el teléfono)',
      code: 'Código de 6 dígitos',
      confirm: 'Confirmar y activar',
      turnOff: 'Desactivar',
      offCode: 'Código actual para desactivar',
      on: 'Verificación en dos pasos activada.',
      off: 'Verificación en dos pasos desactivada.',
      password: 'Cambiar contraseña',
      current: 'Contraseña actual',
      next: 'Contraseña nueva (12 caracteres o más)',
      save: 'Cambiar contraseña',
      passwordChanged: 'Contraseña cambiada. Sus otras sesiones se cerraron.',
    },
  },
  search: {
    label: 'Buscar en el panel',
    placeholder: 'Buscar empresa, persona, pago…',
    shortcut: 'Ctrl K',
    hint: 'Escriba al menos 2 letras.',
    loading: 'Buscando…',
    none: (q: string) => `Nada coincide con «${q}».`,
    failed: 'No se pudo buscar. Inténtelo de nuevo.',
    groups: { tenants: 'Empresas', users: 'Personas', payments: 'Pagos', requests: 'Solicitudes a BVA' },
    payment: (tenant: string, amount: string) => `${tenant} · ${amount}`,
    close: 'Cerrar búsqueda',
  },
  export: {
    button: 'Exportar CSV',
    busy: 'Exportando…',
    failed: 'No se pudo exportar.',
    users: 'Exportar personas',
  },
  metrics: {
    loading: 'Cargando métricas…',
    groups: { visits: 'Visitas a las páginas', business: 'Suscripciones y empresas', ai: 'Inteligencia artificial', people: 'Personas que usan el panel' },
    visits: {
      today: 'Hoy',
      last7: 'Últimos 7 días',
      last30: 'Últimos 30 días',
      clientSites: 'Páginas de clientes (30 días)',
      trend: (pct: number) => (pct === 0 ? 'Igual que los 30 días anteriores' : `${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)} % frente a los 30 días anteriores`),
      trendNew: 'Primeros 30 días con datos',
      chartTitle: 'Visitas por día (30 días)',
      chartLabel: (day: string, views: number) => `${day}: ${views} ${views === 1 ? 'visita' : 'visitas'}`,
      tableDay: 'Día',
      tableViews: 'Visitas',
      topPages: 'Páginas de BVA más vistas',
      topSites: 'Páginas de clientes más vistas',
      none: 'Todavía no hay visitas registradas.',
      privacy: 'Se cuentan visitas sin cookies ni datos de la persona.',
    },
    business: {
      active: 'Suscripciones activas',
      trialing: 'En prueba',
      pastDue: 'Con pago atrasado',
      trialsEnding: 'Pruebas que vencen en 7 días',
      newTenants: 'Empresas nuevas (30 días)',
      conversion: 'Prueba → pago',
      byPlan: 'Por plan',
      byIndustry: 'Por rubro',
      byStatus: 'Suscripciones por estado',
      none: 'Todavía no hay suscripciones.',
      subscriptions: 'suscripciones',
      plans: 'suscripciones',
      companies: 'empresas',
    },
    ai: {
      using: 'Empresas que usaron IA (30 días)',
      licensed: 'Empresas con agentes activos',
      runs: 'Ejecuciones (30 días)',
      okRate: 'Terminaron bien',
      review: 'Pidieron revisión',
      errors: 'Con error',
      topAgents: 'Agentes más usados',
      none: 'Ningún agente se ha ejecutado en 30 días.',
      byResult: 'Cómo terminaron las ejecuciones (30 días)',
      runsUnit: 'ejecuciones',
    },
    people: { active: 'Personas activas', recent: 'Entraron en los últimos 7 días' },
  },
  mail: {
    title: 'Correos a clientes',
    lead: 'Escriba a los dueños (socios) o al equipo de las empresas. Elija una plantilla, filtre a quién va y revise antes de enviar.',
    templates: 'Plantillas',
    templateHelp: 'Puede cambiar el texto. {nombre} y {empresa} se cambian por los datos de cada persona, y {sitio} por la dirección de BVA.',
    blank: 'En blanco',
    audience: 'A quién va',
    statuses: 'Empresas',
    industries: 'Rubro',
    plans: 'Plan',
    roles: 'Personas de cada empresa',
    roleLabels: { owner: 'Dueños (socios)', admin: 'Administradores', agent: 'Colaboradores', viewer: 'Solo lectura' },
    all: 'Todos',
    purpose: 'Tipo de correo',
    purposes: { service: 'Del servicio (avisos, cobros, cambios)', marketing: 'Publicidad (solo a quien la aceptó)' },
    subject: 'Asunto',
    body: 'Mensaje',
    bodyHelp: 'Deje una línea vacía entre párrafos. Una línea con solo un enlace se convierte en botón.',
    chosen: (n: number) => `Solo ${n === 1 ? 'la empresa elegida' : `las ${n} empresas elegidas`} en la lista, sea cual sea su estado.`,
    clearChosen: 'Enviar a todas según los filtros',
    preview: (people: number, tenants: number) => `${people} ${people === 1 ? 'persona' : 'personas'} de ${tenants} ${tenants === 1 ? 'empresa' : 'empresas'}`,
    previewNone: 'Nadie cumple estos filtros.',
    previewMax: (max: number) => `El máximo por envío es ${max}: afine los filtros.`,
    previewLoading: 'Contando destinatarios…',
    sample: 'Algunos destinatarios',
    send: 'Enviar correo',
    sending: 'Enviando…',
    confirm: (people: number) => `Se enviará a ${people} ${people === 1 ? 'persona' : 'personas'}. ¿Continuar?`,
    confirmYes: 'Sí, enviar',
    confirmNo: 'Revisar',
    sent: 'Correo en camino. El avance se ve en el historial.',
    failed: 'No se pudo enviar. Revise los datos e inténtelo de nuevo.',
    required: 'Escriba el asunto y el mensaje.',
    history: 'Enviados',
    historyEmpty: 'Todavía no ha enviado correos desde aquí.',
    historyHead: ['Fecha', 'Asunto', 'Tipo', 'Destinatarios', 'Resultado'],
    result: (sent: number, failed: number) => (failed ? `${sent} enviados · ${failed} fallaron` : `${sent} enviados`),
    statusLabel: { sending: 'Enviando', sent: 'Enviado', failed: 'Fallida' },
    presets: [
      {
        id: 'news',
        label: 'Novedades',
        subject: 'Novedades en su plataforma BVA',
        body: 'Hola {nombre}:\n\nQueremos contarle lo nuevo que ya tiene {empresa} en la plataforma:\n\n- Métricas de visitas a su página\n- Mejoras en el panel y en los agentes de IA\n\nIngrese a su panel para verlo:\n{sitio}/ingresar\n\nGracias por confiar en BVA.',
        purpose: 'service',
        statuses: ['active', 'trial'],
      },
      {
        id: 'payment',
        label: 'Recordatorio de pago',
        subject: 'Recordatorio: su plan de {empresa} está por vencer',
        body: 'Hola {nombre}:\n\nLe recordamos que el plan de {empresa} vence pronto. Para que su página y su panel sigan funcionando sin interrupción, realice el pago antes de la fecha de vencimiento.\n\nSi ya pagó, ignore este correo. Si tiene dudas, responda a este mensaje y le ayudamos.',
        purpose: 'service',
        statuses: ['active'],
      },
      {
        id: 'trial',
        label: 'Prueba por terminar',
        subject: '{empresa}: su prueba gratis está por terminar',
        body: 'Hola {nombre}:\n\nSu prueba gratis de BVA está por terminar. Elija su plan para no perder lo que ya configuró en {empresa}: su página, sus clientes y sus datos quedan tal como están.\n\nVea los planes aquí:\n{sitio}/servicios\n\nSi quiere que le ayudemos a elegir, responda a este correo.',
        purpose: 'service',
        statuses: ['trial'],
      },
      {
        id: 'maintenance',
        label: 'Mantenimiento',
        subject: 'Mantenimiento programado de la plataforma',
        body: 'Hola {nombre}:\n\nVamos a hacer un mantenimiento programado de la plataforma. Durante ese tiempo el panel puede no estar disponible por algunos minutos; su página pública seguirá funcionando.\n\nFecha y hora: [escriba aquí la fecha y la hora]\n\nGracias por su paciencia.',
        purpose: 'service',
        statuses: ['active', 'trial'],
      },
      {
        id: 'ai',
        label: 'Agentes de IA',
        subject: 'Ahorre tiempo en {empresa} con los agentes de IA de BVA',
        body: 'Hola {nombre}:\n\nLos agentes de IA de BVA responden consultas, recuerdan citas, preparan cobros y planifican despachos por usted.\n\n- Funcionan con los datos de su propio panel\n- Usted revisa y aprueba lo importante\n\nConozca los agentes:\n{sitio}/servicios/agentes',
        purpose: 'marketing',
        statuses: ['active', 'trial'],
      },
      {
        id: 'survey',
        label: 'Encuesta',
        subject: '¿Cómo le ha ido con BVA?',
        body: 'Hola {nombre}:\n\nNos gustaría saber cómo le ha ido a {empresa} con la plataforma. Responda este correo con una nota del 1 al 10 y, si quiere, qué podríamos mejorar.\n\nSu opinión nos ayuda a mejorar.',
        purpose: 'service',
        statuses: ['active'],
      },
    ],
  },
}

/* ------------------------------------------------------------------ Panel de empresa: agentes, solicitudes e indicadores */

export const panelExtras = {
  agents: {
    moduleNoLicenses:
      'Su módulo de agentes de IA está activo, pero todavía no tiene agentes con licencia. Contacte a BVA para activarlos; le ayudamos a elegir los que le sirven.',
    noModule: 'Su empresa todavía no tiene el módulo de agentes de IA. Puede ver el catálogo y pedirlo cuando quiera.',
    contact: 'Contactar a BVA',
    contactMessage: (company: string) => `Hola BVA, soy de ${company}. Queremos activar agentes de IA para nuestra empresa.`,
    approve: 'Aprobar',
    approving: 'Aprobando…',
    approved: 'Aprobada',
    approveFailed: 'No se pudo aprobar.',
    showOutput: 'Ver resultado',
    hideOutput: 'Ocultar resultado',
    pending: (n: number) => (n === 1 ? '1 ejecución espera su aprobación' : `${n} ejecuciones esperan su aprobación`),
  },
  tokens: {
    title: 'Tokens para automatizaciones',
    lead: 'Permiten que n8n u otras tareas programadas usen sus agentes sin una sesión. Trátelos como contraseñas.',
    empty: 'Todavía no hay tokens.',
    name: 'Nombre del token (por ejemplo, «n8n facturas»)',
    agents: 'Agentes que podrá ejecutar',
    noAgents: 'Necesita al menos un agente con licencia para crear un token.',
    days: 'Vence en (días)',
    create: 'Crear token',
    creating: 'Creando…',
    once: 'Copie este token ahora: no se volverá a mostrar.',
    value: 'Token nuevo',
    copy: 'Copiar',
    copied: 'Copiado',
    dismiss: 'Ya lo guardé',
    revoke: 'Revocar',
    revoked: 'Revocado',
    expired: 'Vencido',
    active: 'Activo',
    expires: (date: string) => `Vence el ${date}`,
    lastUsed: (date: string) => `Último uso: ${date}`,
    neverUsed: 'Sin uso todavía',
    required: 'Escriba un nombre, elija al menos un agente e indique de 1 a 365 días.',
    failed: 'No se pudo completar. Inténtelo de nuevo.',
  },
  requests: {
    manage: 'Gestionar',
    close: 'Cerrar',
    status: 'Estado de la solicitud',
    assignee: 'Responsable',
    nobody: 'Sin asignar',
    notes: 'Notas internas',
    notesHelp: 'Solo las ve su equipo. No las ve el cliente.',
    noNotes: 'Sin notas todavía.',
    note: 'Nueva nota',
    addNote: 'Agregar nota',
    saving: 'Guardando…',
    saved: 'Guardado.',
    failed: 'No se pudo guardar. Inténtelo de nuevo.',
    loading: 'Cargando el seguimiento…',
    loadFailed: 'No se pudo cargar el seguimiento.',
  },
  indicators: {
    fxTitle: 'Tipo de cambio del día',
    fxLead: 'Referencia del Banco Central de Costa Rica para el dólar.',
    buy: 'Compra',
    sell: 'Venta',
    date: (date: string) => `Publicado el ${date}`,
    loading: 'Consultando…',
    fxError: 'El tipo de cambio no está disponible en este momento.',
    weatherTitle: 'Clima para sus huéspedes',
    weatherLead: 'Pronóstico de los próximos días.',
    spot: 'Zona',
    rain: (p: number) => `${p} % de lluvia`,
    weatherError: 'El pronóstico no está disponible en este momento.',
    spots: [
      { id: 'san-jose', label: 'San José', lat: 9.93, lon: -84.08 },
      { id: 'la-fortuna', label: 'La Fortuna', lat: 10.47, lon: -84.64 },
      { id: 'liberia', label: 'Liberia', lat: 10.63, lon: -85.44 },
      { id: 'tamarindo', label: 'Tamarindo', lat: 10.3, lon: -85.84 },
      { id: 'monteverde', label: 'Monteverde', lat: 10.31, lon: -84.82 },
      { id: 'manuel-antonio', label: 'Manuel Antonio', lat: 9.39, lon: -84.14 },
      { id: 'puerto-viejo', label: 'Puerto Viejo', lat: 9.66, lon: -82.75 },
    ],
  },
}

export const agentStore = {
  title: 'Tienda de agentes',
  trial: 'Prueba gratuita',
  catalog: 'Agentes y paquetes',
  mine: 'Mis agentes',
  usage: 'Consumo',
  history: 'Compras y pagos',
  contact: 'Escríbanos para activarlo',
  contactMessage: (company: string) => `Deseo activar la compra de agentes para ${company}.`,
  failed: 'No se pudo completar. Inténtelo de nuevo.',
  saved: 'Listo. Los datos se actualizarán.',
  buy: 'Comprar',
  owned: 'Ya lo tiene contratado',
  terms:
    'Acepto el cobro mensual recurrente, que puedo cancelar cuando quiera; el agente sigue hasta el fin del periodo pagado',
  extraTerms: 'Acepto el cobro único de las ejecuciones extra seleccionadas.',
  total: 'Total con IVA',
  payWith: 'Forma de pago',
  providers: { onvo: 'Tarjeta (ONVO)', simulated: 'Pago de prueba', paypal: 'PayPal' } as Record<string, string>,
  usd: (amount: string, rate: number) =>
    `PayPal cobra en dólares: US$ ${amount} (tipo de cambio ₡${rate.toLocaleString('es-CR')}). Su banco puede aplicar su propio cambio.`,
  confirming: 'Revisando su pago con PayPal…',
  base: ' + IVA',
  monthly: ' al mes',
  runs: (n: number) => `${n.toLocaleString('es-CR')} ejecuciones`,
  trialLead: (days: number, runs: number) =>
    `Pruebe un agente ${days} días con ${runs.toLocaleString('es-CR')} ejecuciones.`,
  try: 'Probar gratis',
  savings: (amount: string) => `Ahorra ${amount} frente a comprarlos sueltos.`,
  status: {
    active: 'Activa',
    grace: 'En gracia',
    paused: 'Pausada',
    cancelled: 'Cancelada',
    pending: 'Pendiente',
    paid: 'Pagada',
    failed: 'Fallida',
    expired: 'Vencida',
    refunded: 'Reembolsada',
    review: 'En revisión',
    disputed: 'En disputa',
  },
  grace: (day: string) => `En gracia: pago pendiente hasta ${day}`,
  ends: (day: string) => `Termina el ${day}`,
  next: (day: string) => `Próximo cobro: ${day}`,
  cancel: 'Cancelar renovación',
  confirm: 'Confirmar cancelación',
  back: 'Volver',
  resume: 'Seguir renovando',
  extra: 'Comprar ejecuciones extra',
  blocks: 'Bloques de 100 (1 a 10)',
  used: (used: number, included: number, extra: number) =>
    `${used.toLocaleString('es-CR')} usadas / ${included.toLocaleString('es-CR')} incluidas + ${extra.toLocaleString('es-CR')} extra`,
  continue: 'Continuar pago',
  test: 'Pago de prueba',
  approve: 'Aprobar',
  reject: 'Rechazar',
  empty: 'No hay registros todavía.',
  payment: 'Pago',
  order: 'Compra',
  agent: 'Agente',
}
export const adminAgentSales = {
  title: 'Venta de agentes',
  stats: [
    'Suscripciones activas',
    'En gracia',
    'Pausadas',
    'Ingreso mensual recurrente',
    'Cobrado este mes',
    'Costo de IA este mes',
    'Margen',
  ],
  prices: 'Precios',
  product: 'Producto',
  price: 'Precio sin IVA',
  runs: 'Ejecuciones incluidas',
  active: 'Activo',
  save: 'Guardar',
  subscriptions: 'Suscripciones por empresa',
  pause: 'Pausar',
  resume: 'Reactivar',
  paid: 'Simular cobro: aprobado',
  failed: 'Simular cobro: rechazado',
  orders: 'Compras recientes',
  usage: 'Consumo por empresa',
  courtesy: 'Regalar un agente',
  tenant: 'Empresa',
  agent: 'Agente',
  months: 'Meses (1 a 12)',
  optionalRuns: 'Ejecuciones (opcional)',
  grant: 'Regalar',
  choose: 'Seleccione una opción',
  marginNote: 'Margen = cobrado este mes sin IVA menos el costo estimado de la IA (con tarifa de hora pico).',
  filterCompany: 'Filtrar por empresa',
  allCompanies: 'Todas las empresas',
  all: 'Todos',
  subscriptionStatus: 'Estado de la suscripción',
  orderStatus: 'Estado de la compra',
  pauseQuestion: '¿Pausar? La empresa deja de usar estos agentes.',
  pauseYes: 'Sí, pausar',
  pauseNo: 'No',
  ordersLead: 'Las 50 compras más recientes.',
  usageLead: 'Cupo del periodo; el más gastado primero. Desde 80 % conviene ofrecer ejecuciones extra.',
  tabs: { assign: 'Asignación', analytics: 'Analítica', prices: 'Precios' },
  tabsLabel: 'Secciones de venta de agentes',
  groups: { subscriptions: 'Suscripciones', finance: 'Finanzas del mes' },
  assign: {
    title: 'Asignar agentes',
    lead: 'Elija la empresa y marque los agentes que tendrá. La vigencia empieza al guardar, cuando se recibe la solicitud de activación con el pago.',
    company: 'Empresa',
    choose: 'Seleccione una empresa',
    off: 'Sin activar',
    since: (day: string) => `Activo desde el ${day}`,
    note: 'Desmarcar un agente lo termina; queda el historial. Lo que no cambie no se toca.',
    save: (n: number) => (n === 0 ? 'Sin cambios' : n === 1 ? 'Guardar 1 cambio' : `Guardar ${n} cambios`),
    saved: 'Agentes actualizados.',
    failed: 'No se pudieron guardar los agentes. Inténtelo de nuevo.',
  },
  subscriptionHead: ['Empresa', 'Agentes', 'Total', 'Vence', 'Estado', 'Acciones'],
  orderHead: ['Empresa', 'Producto', 'Total', 'Fecha', 'Estado'],
  usageHead: ['Empresa', 'Agente', 'Consumo', 'Usado', 'Vence'],
}

export const httpErrors = { tooMany: 'Hizo muchas acciones seguidas. Espere un minuto e inténtelo de nuevo.' }

export const subscriptionConfirmation = { question: '¿Seguro que desea cancelar la suscripción?', yes: 'Sí, cancelar', no: 'No' }

export const auditActions: Record<string, string> = {
  'auth.login.success': 'Inició sesión',
  'auth.login.failed': 'Intento de ingreso fallido',
  'auth.logout': 'Cerró sesión',
  'auth.password_forgot': 'Solicitó recuperar la contraseña',
  'auth.password_reset': 'Restableció la contraseña',
  'account.profile_update': 'Editó su perfil',
  'account.password_change': 'Cambió su contraseña',
  'account.deletion_request': 'Solicitó eliminar su cuenta',
  'account.deletion_completed': 'Completó la baja de cuenta',
  'account.deletion_rejected': 'Rechazó la baja de cuenta',
  'crm.export': 'Exportó datos del CRM',
  'tenant.create': 'Creó la empresa',
  'tenant.update': 'Editó la empresa',
  'tenant.register': 'Registró la empresa',
  'tenant.modules.update': 'Actualizó los módulos de la empresa',
  'tenant.branding.update': 'Editó la marca de la empresa',
  'user.create': 'Creó un usuario',
  'user.update': 'Editó un usuario',
  'user.disable': 'Deshabilitó un usuario',
  'user.password_reset_sent': 'Envió el restablecimiento de contraseña',
  'request.create': 'Creó una solicitud',
  'request.update': 'Editó una solicitud',
  'request.note.add': 'Agregó una nota a la solicitud',
  'tenant.request.update': 'Editó una solicitud de la empresa',
  'tenant.request.note.add': 'Agregó una nota a la solicitud de la empresa',
  'subscription.create': 'Creó una suscripción',
  'subscription.update': 'Editó una suscripción',
  'subscription.payment.create': 'Registró un pago de suscripción',
  'subscription.payment.update': 'Actualizó un pago de suscripción',
  'campaign.create': 'Creó una campaña',
  'campaign.update': 'Editó una campaña',
  'campaign.pause': 'Pausó una campaña',
  'legal.publish': 'Publicó un documento legal',
  'security.block.user': 'Bloqueó un usuario',
  'security.block.ip': 'Bloqueó una dirección IP',
  'security.block.ip.manual': 'Bloqueó una dirección IP manualmente',
  'security.unblock.ip': 'Desbloqueó una dirección IP',
  'security.unblock.user': 'Desbloqueó un usuario',
  'security.session.revoke': 'Revocó una sesión',
  'platform.note.create': 'Creó una nota',
  'platform.note.update': 'Editó una nota',
}

/** Soporte de superadmin: textos compartidos por bitácora y usuarios. */
export const adminSupport = {
  runsTitle: 'Bitácora de agentes',
  runsLead: 'Consulte las ejecuciones de todas las empresas. La salida del agente se omite para proteger los datos personales.',
  tenantFilter: 'ID de empresa', agentFilter: 'Código del agente', resultFilter: 'Resultado', all: 'Todos',
  results: { ok: 'Correcto', revisar: 'Por revisar', error: 'Error' },
  runHead: ['Fecha', 'Empresa', 'Agente', 'Resultado', 'Duración (ms)'], noRuns: 'No hay ejecuciones con estos filtros.',
  usersTitle: 'Usuarios', usersLead: 'Envíe un enlace de restablecimiento o cambie el estado de acceso de un usuario de esta empresa.',
  userHead: ['Nombre', 'Correo', 'Rol', 'Estado', 'Último ingreso', 'Acciones'], noUsers: 'Esta empresa no tiene usuarios.',
  roles: { owner: 'Dueño', admin: 'Administrador', agent: 'Colaborador', viewer: 'Auditor' },
  statuses: { active: 'Activo', disabled: 'Desactivado', invited: 'Invitado' }, never: 'Sin ingresos',
  sendLink: 'Enviar enlace', activate: 'Activar', disable: 'Desactivar', confirmTitle: 'Confirmar', cancel: 'Cancelar',
  confirm: (email: string, action: 'link' | 'active' | 'disabled') => action === 'link'
    ? `¿Desea enviar un enlace de restablecimiento a ${email}?`
    : action === 'disabled' ? `¿Desea desactivar a ${email}? Se cerrarán sus sesiones y se revocará su acceso.` : `¿Desea activar a ${email}?`,
  linkSent: 'Se envió el enlace de restablecimiento por correo.', saved: 'Se actualizó el estado del usuario.', error: 'No se pudo completar la acción. Inténtelo de nuevo.',
}

export const wahaRulesText = { keyword: 'Palabra o frase clave', reply: 'Respuesta fija', remove: '¿Desea eliminar esta respuesta fija?' }

export const logisticsRoute = {
  title: 'Ruta de reparto', address: 'Dirección', order: 'Pedido (identificador)', add: 'Agregar parada',
  up: 'Subir', down: 'Bajar', delivered: 'Entregada', failed: 'Fallida', pending: 'Pendiente',
  empty: 'Este despacho todavía no tiene paradas.', remove: 'Borrar o desactivar',
  confirm: '¿Desea borrar este registro? Si tiene despachos, quedará inactivo para conservar el historial.',
  removed: 'Se eliminó el registro o se desactivó para conservar su historial de despachos.',
  assignedTo: 'Asignar responsable',
}

/** Facturación del panel de la empresa: plan, módulos y agentes de IA en una factura junta o separada. */
export const billing = {
  title: 'Facturación',
  lead: 'Lo que paga a BVA por su página, sus módulos y sus agentes de IA. Montos con IVA incluido.',
  summaryTitle: 'Su cuenta con BVA',
  summaryLink: 'Ver facturación',
  standing: {
    al_dia: { label: 'Al día', text: 'Todo está pagado. Puede contratar agentes y módulos cuando quiera.' },
    gracia: {
      label: 'Pago pendiente',
      text: 'Tiene 5 días de gracia: su panel y su página siguen funcionando, pero no puede contratar servicios nuevos hasta ponerse al día.',
    },
    vencida: {
      label: 'Vencida',
      text: 'Pasaron los 5 días de gracia: su página pública está apagada y el panel no acepta cambios. Al pagar vuelve todo.',
    },
    sin_plan: { label: 'Sin plan', text: 'Su cuenta todavía no tiene un plan registrado. Escríbanos para activarlo.' },
  },
  kpi: { monthly: 'Paga al mes', next: 'Próximo cobro', plan: 'Página y módulos', agents: 'Agentes de IA', agentsCount: (n: number) => (n === 1 ? '1 agente activo' : `${n} agentes activos`) },
  mode: { label: 'Cómo ver la factura', junta: 'Una sola factura', separada: 'Por separado' },
  sections: { all: 'Factura del mes', plan: 'Página y módulos', agents: 'Agentes de IA' },
  head: ['Concepto', 'Renueva', 'Estado', 'Al mes'],
  subtotal: 'Subtotal',
  total: 'Total al mes',
  note: 'Un plan anual se muestra repartido por mes. Los agentes se cobran aparte, cada uno en su fecha.',
  yearly: (amount: string) => `Anual: ${amount}`,
  endsAtPeriod: 'Termina al cierre del periodo',
  empty: 'Todavía no hay nada facturado.',
  statuses: { active: 'Activo', trialing: 'En prueba', past_due: 'Pago pendiente', grace: 'En gracia', paused: 'Pausado', cancelled: 'Cancelado' } as Record<string, string>,
  payments: 'Pagos registrados',
  paymentsHead: ['Fecha', 'Concepto', 'Estado', 'Monto'],
  noPayments: 'Todavía no hay pagos registrados.',
  paymentStatuses: { paid: 'Pagado', pending: 'Por confirmar', rejected: 'Rechazado', failed: 'Fallido', refunded: 'Reembolsado', disputed: 'En disputa' } as Record<string, string>,
  conceptAgents: 'Agentes de IA',
  actions: {
    print: 'Imprimir o guardar en PDF',
    agents: 'Contratar agentes',
    modules: 'Sumar módulos',
    blocked: 'Póngase al día para contratar servicios nuevos.',
    pay: 'Coordinar el pago por WhatsApp',
    paypal: (amount: string) => `Pagar con PayPal (US$ ${amount})`,
    paypalNote: (rate: number, end: string) =>
      `Paga el periodo que empieza el ${end}. PayPal cobra en dólares al tipo de cambio de ₡${rate.toLocaleString('es-CR')}; al confirmarse, su plan se renueva solo.`,
    paypalLater: (day: string) => `Su plan está pagado. Podrá pagar el siguiente periodo con PayPal desde el ${day}.`,
    paypalChecking: 'Revisando su pago con PayPal…',
    paypalResult: {
      paid: 'Pago recibido. Su plan quedó renovado.',
      pending: 'PayPal recibió su pago y BVA lo está revisando.',
      unpaid: 'El pago no se completó en PayPal. Puede intentarlo de nuevo.',
    } as Record<string, string>,
    paypalFailed: 'No se pudo iniciar el pago con PayPal. Inténtelo de nuevo o escríbanos.',
    payMessage: (company: string) => `Hola BVA, soy de ${company} y quiero ponerme al día con el pago.`,
  },
}

/** Datos del negocio de ejemplo que usan las demostraciones de agentes (salen de blankPreview.templates). */
export type DemoBusiness = { name: string; items: readonly { name: string; price: string }[]; hours: string; address: string }
const item = (b: DemoBusiness, i: number) => b.items[i % b.items.length] ?? { name: 'Servicio', price: '₡10 000' }

/**
 * Vista previa de los agentes en /servicios/agentes: qué recibe cada uno, qué consulta y qué entrega,
 * con los negocios de la galería. Es una simulación con datos de ejemplo: no llama a la IA ni gasta
 * ejecuciones. Probarlo de verdad pide una cuenta.
 */
export const agentDemo = {
  eyebrow: 'Vista previa',
  title: 'Véalos trabajar antes de contratarlos',
  lead: 'Elija un agente y un negocio de ejemplo. Verá qué le llega, qué revisa en los datos y qué le entrega, paso a paso.',
  agentLabel: 'Agente',
  businessLabel: 'Elija el ejemplo',
  dialogOf: (name: string) => `Cómo funciona: ${name}`,
  close: 'Cerrar',
  pageHint: 'Es la página de ejemplo de la galería: puede recorrerla.',
  simulated: 'Simulación con datos de ejemplo · no usa IA ni gasta ejecuciones',
  sitePanel: 'Página del negocio',
  seeSite: 'Ver la página completa',
  runPanel: 'Lo que hace el agente',
  inputTitle: 'Le llega',
  stepsTitle: 'Revisa',
  outputTitle: 'Entrega',
  working: 'Trabajando…',
  replay: 'Ver de nuevo',
  status: { ok: 'Listo para usar', revisar: 'Queda para que una persona lo apruebe' },
  statusHint: {
    ok: 'El agente revisó sus propios datos antes de entregar.',
    revisar: 'Por seguridad, esto no sale sin que alguien de su equipo lo vea.',
  },
  triggers: {
    cliente: 'Un cliente escribe por WhatsApp',
    equipo: 'Alguien de su equipo pregunta en el panel',
    programado: 'Se ejecuta solo, todos los días',
    correo: 'Llega un correo al buzón de facturas',
  },
  try: {
    title: '¿Quiere probarlo con su negocio?',
    lead: 'Las pruebas reales usan inteligencia artificial, así que se hacen desde una cuenta: así nadie gasta ejecuciones sin necesidad. La prueba gratuita incluye ejecuciones para cada agente.',
    register: 'Crear mi cuenta gratis',
    login: 'Ya tengo cuenta',
    panel: 'Probarlo en mi panel',
    panelLead: 'Ya tiene una sesión abierta: pruébelo con los datos de su empresa en la pestaña Agentes.',
    readyTitle: 'Este agente ya está listo para probarlo con su negocio',
    readyPanelLead: 'Ya tiene una sesión abierta: lo llevamos a su panel con este agente abierto y los datos de su empresa.',
  },
  /** Etiqueta de los agentes que ya se pueden probar de verdad en el panel. */
  ready: 'Listo para probar',
  preview: 'Ver cómo funciona',
  scripts: {
    atencion: (b: DemoBusiness) => ({
      trigger: 'cliente' as const,
      input: `Hola, ¿cuánto cuesta ${item(b, 0).name.toLowerCase()}? ¿Atienden el sábado?`,
      steps: [
        { tool: 'buscar_catalogo', label: 'Busca el precio en su catálogo', result: `${item(b, 0).name}: ${item(b, 0).price}` },
        { tool: 'registrar_prospecto', label: 'Guarda el contacto en su CRM', result: 'Prospecto nuevo, canal WhatsApp' },
      ],
      output: [
        `¡Hola! ${item(b, 0).name} cuesta ${item(b, 0).price}.`,
        `Atendemos ${b.hours.charAt(0).toLowerCase()}${b.hours.slice(1).replace(/\.$/, '')}.`,
        '¿Le aparto un espacio? Solo necesito su nombre.',
      ],
      status: 'ok' as const,
    }),
    rag: (b: DemoBusiness) => ({
      trigger: 'equipo' as const,
      input: `¿Qué tenemos parecido a ${item(b, 1).name.toLowerCase()} y en cuánto sale?`,
      steps: [{ tool: 'buscar_catalogo', label: 'Busca en el catálogo de la empresa', result: `${b.items.length} productos o servicios encontrados` }],
      output: [
        `${item(b, 1).name}: ${item(b, 1).price}.`,
        `También: ${item(b, 2).name} (${item(b, 2).price}).`,
        `Fuente: catálogo de ${b.name}. Si algo no está ahí, el agente lo dice en vez de inventarlo.`,
      ],
      status: 'ok' as const,
    }),
    citas: (b: DemoBusiness) => ({
      trigger: 'programado' as const,
      input: 'Preparar los recordatorios de las citas de mañana.',
      steps: [{ tool: 'citas_del_dia', label: 'Revisa la agenda de mañana', result: '4 citas, 1 sin teléfono' }],
      output: [
        `María Rojas · 9:00 a. m. · ${item(b, 0).name}: «Le esperamos mañana en ${b.name}».`,
        `Andrés Solano · 11:30 a. m. · ${item(b, 1).name}: recordatorio listo.`,
        'Paola Jiménez · 2:00 p. m.: recordatorio listo.',
        'Karla Vargas · 4:00 p. m.: no tiene teléfono, avisar desde recepción.',
      ],
      status: 'revisar' as const,
    }),
    reservas: (b: DemoBusiness) => ({
      trigger: 'programado' as const,
      input: 'Revisar la ocupación y el clima del fin de semana.',
      steps: [
        { tool: 'ocupacion', label: 'Revisa la ocupación', result: 'Sábado 92 %, domingo 58 %' },
        { tool: 'clima', label: 'Consulta el pronóstico', result: 'Domingo: lluvia después de las 2:00 p. m.' },
      ],
      output: [
        'Sábado casi lleno: mantenga la tarifa y abra lista de espera.',
        `Domingo: ofrezca ${item(b, 1).name.toLowerCase()} en la mañana, antes de la lluvia.`,
        'Sugerencia: promoción para el domingo por la tarde en redes.',
      ],
      status: 'ok' as const,
    }),
    ventas: (b: DemoBusiness) => ({
      trigger: 'programado' as const,
      input: 'Dar seguimiento a los prospectos que dejaron de responder.',
      steps: [
        { tool: 'prospectos_estancados', label: 'Busca prospectos sin respuesta', result: '3 sin contestar hace más de 7 días' },
        { tool: 'buscar_catalogo', label: 'Revisa qué les interesaba', result: `${item(b, 0).name}, ${item(b, 2).name}` },
      ],
      output: [
        `Luis Mora: «¿Pudo ver la propuesta de ${item(b, 0).name.toLowerCase()}? Con gusto le aclaro dudas».`,
        `Sofía Campos: recordarle ${item(b, 2).name.toLowerCase()} (${item(b, 2).price}).`,
        'Javier Ruiz: pasar a «perdido» si no responde esta semana.',
      ],
      status: 'ok' as const,
    }),
    cobros: () => ({
      trigger: 'programado' as const,
      input: 'Preparar los recordatorios de pago de la semana.',
      steps: [
        { tool: 'cuentas_por_cobrar', label: 'Revisa las cuentas por cobrar', result: '5 facturas vencidas · ₡412 000' },
        { tool: 'tipo_cambio', label: 'Consulta el tipo de cambio', result: 'Referencia del BCCR del día' },
      ],
      output: [
        'Tres clientes con 5 a 10 días de atraso: recordatorio amable.',
        'Ferretería Sol, 35 días: tono firme y propuesta de pago en dos partes.',
        'Total por cobrar calculado en código, no por la IA: ₡412 000.',
      ],
      status: 'revisar' as const,
    }),
    inventario: (b: DemoBusiness) => ({
      trigger: 'programado' as const,
      input: 'Revisar qué se va a acabar esta semana.',
      steps: [{ tool: 'movimiento_inventario', label: 'Revisa ventas y existencias', result: '28 días de movimiento analizados' }],
      output: [
        `${item(b, 2).name}: se acaba en 2 días. Pida 80 unidades hoy.`,
        `${item(b, 0).name}: alcanza para 18 días.`,
        `${item(b, 1).name}: se vende poco; no conviene reponer todavía.`,
      ],
      status: 'revisar' as const,
    }),
    logistica: () => ({
      trigger: 'programado' as const,
      input: 'Armar las rutas de entrega de hoy.',
      steps: [
        { tool: 'despachos_del_dia', label: 'Revisa los pedidos por entregar', result: '14 entregas con horario' },
        { tool: 'flota', label: 'Revisa los vehículos', result: '3 vehículos, capacidad suficiente' },
        { tool: 'clima', label: 'Consulta el pronóstico', result: 'Lluvia en Cartago a las 3:00 p. m.' },
      ],
      output: [
        'Ruta 1 · San José centro: 6 entregas, sale 8:00 a. m.',
        'Ruta 2 · Heredia: 5 entregas, sale 8:30 a. m.',
        'Ruta 3 · Cartago: 3 entregas, antes de la 1:00 p. m. por la lluvia.',
      ],
      status: 'ok' as const,
    }),
    facturas: () => ({
      trigger: 'correo' as const,
      input: 'Factura electrónica de un proveedor (XML de Hacienda).',
      steps: [{ tool: 'tipo_cambio', label: 'Convierte la moneda si viene en dólares', result: 'Venía en colones: no hace falta' }],
      output: [
        'Proveedor: Distribuidora Central S. A. · factura 00100001010000004512.',
        'Subtotal ₡88 500 · IVA 13 % ₡11 505 · total ₡100 005.',
        'Los montos cuadran: queda en facturas recibidas.',
      ],
      status: 'ok' as const,
    }),
    contable: () => ({
      trigger: 'equipo' as const,
      input: '¿Cómo cerró el mes y cuánto IVA debemos?',
      steps: [
        { tool: 'resumen_ventas', label: 'Suma las ventas del mes', result: 'Noviembre: ₡3 480 000' },
        { tool: 'tipo_cambio', label: 'Convierte las ventas en dólares', result: 'Al tipo de cambio del BCCR' },
      ],
      output: [
        'Ventas del mes: ₡3 480 000 (+8 % frente a octubre).',
        'IVA por declarar (el de sus ventas menos el de sus compras): ₡400 354.',
        'Alerta: 2 gastos sin factura electrónica de respaldo.',
      ],
      status: 'revisar' as const,
    }),
    analista: (b: DemoBusiness) => ({
      trigger: 'equipo' as const,
      input: '¿Cómo nos fue este mes?',
      steps: [
        { tool: 'resumen_ventas', label: 'Revisa las ventas', result: '+12 % frente al mes pasado' },
        { tool: 'embudo_prospectos', label: 'Revisa el embudo de prospectos', result: '38 % se convierten en clientes' },
        { tool: 'resumen_citas', label: 'Revisa las citas', result: '9 % no se presentaron' },
      ],
      output: [
        `Lo que más se vendió: ${item(b, 0).name}.`,
        'Las ventas subieron 12 %; los sábados son el mejor día.',
        'Recomendación: recordatorio el día antes para bajar las ausencias.',
      ],
      status: 'ok' as const,
    }),
    rrhh: () => ({
      trigger: 'equipo' as const,
      input: '¿Cuántas vacaciones le quedan a cada persona y cuánto es el aguinaldo?',
      steps: [{ tool: 'listar_personal', label: 'Revisa el personal', result: '6 personas en planilla' }],
      output: [
        'Ana Quesada: 6 días de vacaciones disponibles.',
        'Aguinaldo estimado de diciembre: ₡1 920 000 en total.',
        'Es una guía según el Código de Trabajo; un caso con despido pide abogado.',
      ],
      status: 'revisar' as const,
    }),
    cumplimiento: () => ({
      trigger: 'programado' as const,
      input: 'Revisión mensual de accesos y datos personales.',
      steps: [{ tool: 'resumen_bitacora', label: 'Revisa la bitácora del mes', result: '214 movimientos en 30 días' }],
      output: [
        'Consentimientos de clientes: al día (Ley 8968).',
        'Un usuario administrador no entra hace 60 días: conviene quitarle el acceso.',
        'Sin descargas masivas de datos fuera de horario.',
      ],
      status: 'ok' as const,
    }),
    redes: (b: DemoBusiness) => ({
      trigger: 'equipo' as const,
      input: 'Ideas de publicaciones para esta semana.',
      steps: [{ tool: 'buscar_catalogo', label: 'Revisa qué ofrece el negocio', result: `${b.items.length} productos o servicios` }],
      output: [
        `Lunes: «Empiece la semana con ${item(b, 0).name.toLowerCase()}» + foto del local.`,
        `Miércoles: ${item(b, 1).name} a ${item(b, 1).price}, con llamada a escribir por WhatsApp.`,
        `Viernes: detrás de escena del equipo de ${b.name}.`,
      ],
      status: 'revisar' as const,
    }),
    multimedia: (b: DemoBusiness) => ({
      trigger: 'equipo' as const,
      input: `Guion de un video corto para ${item(b, 0).name.toLowerCase()}.`,
      steps: [{ tool: 'buscar_catalogo', label: 'Revisa el producto o servicio', result: `${item(b, 0).name}: ${item(b, 0).price}` }],
      output: [
        'Toma 1 (0–3 s): primer plano, con el nombre en pantalla.',
        `Toma 2 (3–10 s): cómo se prepara o se hace, en ${b.address}.`,
        `Cierre (10–15 s): «${item(b, 0).price}. Escríbanos por WhatsApp».`,
      ],
      status: 'revisar' as const,
    }),
  },
}

/* ------------------------------------------------------------------ Sección de cada agente en el panel */

type ModuleName = 'crm' | 'appointments' | 'tourism' | 'commerce' | 'campaigns' | 'ai_agents'

/** Sección propia de cada agente comprado (grupo «Agentes de IA» del menú del panel). */
export const agentSections = {
  names: {
    atencion: 'Atención al cliente', rag: 'Preguntas frecuentes', citas: 'Confirmación de citas', reservas: 'Ocupación y reservas',
    ventas: 'Seguimiento de prospectos', cobros: 'Gestión de cobros', inventario: 'Alertas de inventario', logistica: 'Planificador de despachos',
    facturas: 'Lector de facturas', contable: 'Asistente contable', analista: 'Analista de datos', rrhh: 'Recursos humanos',
    cumplimiento: 'Cumplimiento y datos', redes: 'Redes sociales', multimedia: 'Contenido multimedia',
  } as Record<string, string>,
  leads: {
    atencion: 'Pegue el mensaje de un cliente y el agente le prepara la respuesta con sus precios reales. Lo delicado lo pasa a una persona.',
    rag: 'Responde dudas sobre sus servicios y productos con la información de su catálogo, aquí y en su WhatsApp.',
    citas: 'Prepara el WhatsApp de confirmación de cada cita del día que elija y le avisa cuáles no tienen teléfono.',
    reservas: 'Mide la ocupación de sus propiedades, encuentra las semanas flojas y propone promociones.',
    ventas: 'Encuentra los prospectos que se están enfriando, le dice a quién llamar primero y le redacta el mensaje.',
    cobros: 'Prepara los recordatorios de pago de las cuentas vencidas, con el saldo exacto y el tono según el atraso.',
    inventario: 'Calcula qué reponer y cuánto según lo que vende, y qué productos están quietos.',
    logistica: 'Arma las rutas del día según sus camiones, choferes, pesos, horarios y el clima.',
    facturas: 'Lee la factura de un proveedor (texto del correo o XML), revisa que los montos cuadren y la registra.',
    contable: 'Cierra el periodo con sus ventas reales: ingresos, IVA, alertas y recomendaciones para su contador.',
    analista: 'Compara sus ventas, prospectos y citas, y le dice dónde poner la atención.',
    rrhh: 'Responde dudas de aguinaldo, vacaciones y jornadas según el Código de Trabajo. Todo pasa por revisión.',
    cumplimiento: 'Le orienta sobre la Ley 8968 para manejar los datos de sus clientes, siempre con revisión legal.',
    redes: 'Prepara publicaciones con sus productos y precios reales para que usted las apruebe.',
    multimedia: 'Redacta textos, guiones de video y la idea de la imagen de una pieza de marketing.',
  } as Record<string, string>,
  moduleNames: {
    crm: 'Clientes (CRM)', appointments: 'Citas y agenda', tourism: 'Turismo y reservas', commerce: 'Comercio (ventas, cobros y logística)',
    campaigns: 'Campañas y redes', ai_agents: 'Agentes de IA',
  } as Record<ModuleName, string>,
  missingData: (modules: string) =>
    `Este agente trabaja con los datos de ${modules}. Su empresa todavía no tiene ese módulo, así que no tendrá con qué trabajar.`,
  missingAction: (module: string) => `Para usar el resultado (guardar o enviar) necesita el módulo de ${module}.`,
  askModule: 'Ver módulos',
  dataTitle: 'Sus datos que usa este agente',
  dataEmpty: 'Todavía no hay datos aquí. El agente trabaja con lo que usted registre.',
  dataError: 'No pudimos cargar estos datos.',
  openModule: 'Abrir el módulo',
  runTitle: 'Ponerlo a trabajar',
  notConfigured: 'La IA todavía no está configurada en el servidor de BVA. Escríbanos por Soporte.',
  cannotRun: 'Su rol puede ver esta sección, pero no ejecutar este agente.',
  latest: 'Último resultado',
  historyTitle: 'Ejecuciones anteriores',
  historyEmpty: 'Todavía no ha puesto a trabajar a este agente.',
  view: 'Ver',
  viewing: 'Viendo',
  approveFirst: 'Este resultado quedó en revisión: apruébelo para poder usarlo.',
  approveOwner: 'Este resultado quedó en revisión: una persona dueña o administradora debe aprobarlo antes de usarlo.',
  approve: 'Aprobar',
  approving: 'Aprobando…',
  viewerNote: 'Su rol ve el historial, pero no el contenido de los resultados.',
  actions: {
    title: 'Qué hacer con el resultado',
    whatsapp: 'Enviar por WhatsApp',
    whatsappSent: 'Enviado desde el panel',
    whatsappOpened: 'Abierto en WhatsApp',
    whatsappNote: 'Si el cliente ya le escribió, el mensaje sale desde su número conectado. Si no, se abre WhatsApp con el mensaje listo y usted solo pulsa Enviar.',
    popupBlocked: 'Su navegador bloqueó la ventana. Abra WhatsApp aquí:',
    openLink: 'Abrir WhatsApp',
    noPhone: 'Sin teléfono registrado',
    phoneLabel: 'Teléfono del cliente',
    social_drafts: 'Guardar como borradores en Redes sociales',
    socialDone: (n: number) => `${n} ${n === 1 ? 'borrador guardado' : 'borradores guardados'} en Redes sociales`,
    report_file: 'Guardar el reporte en PDF en Archivos',
    restock_file: 'Guardar el pedido de reposición en PDF en Archivos',
    fileDone: 'Guardado en Archivos',
    supplier_invoice: 'Registrar la factura',
    invoiceDone: 'Factura registrada: está abajo, para aprobarla',
    assign_dispatches: 'Asignar las rutas a los despachos',
    dispatchDone: (n: number) => `${n} ${n === 1 ? 'despacho asignado' : 'despachos asignados'} con su camión y chofer`,
    notInvoice: 'El agente no reconoció una factura: no hay nada que registrar.',
    working: 'Un momento…',
    failed: 'No se pudo hacer. Inténtelo de nuevo.',
    goTo: { redes: 'Ver Redes sociales', archivos: 'Ver Archivos', logistica: 'Ver Logística', whatsapp: 'Ver WhatsApp' } as Record<string, string>,
    nothing: 'Este resultado no tiene mensajes para enviar.',
    manageOnly: 'Solo una persona dueña o administradora puede hacer esto.',
  },
  rag: {
    title: 'Respuestas automáticas por WhatsApp',
    text: 'Con su número de WhatsApp conectado, este agente responde solo las preguntas de sus clientes con los precios y datos de su catálogo. Lo que no sabe lo deja para una persona.',
    open: 'Ver WhatsApp',
  },
  invoices: {
    title: 'Facturas de proveedores registradas',
    empty: 'Todavía no hay facturas registradas.',
    approve: 'Aprobar',
    reject: 'Rechazar',
    statuses: { pending: 'Por revisar', approved: 'Aprobada', rejected: 'Rechazada' } as Record<string, string>,
    failed: 'No se pudo guardar la revisión.',
  },
}
