/**
 * Prueba el correo saliente con el .env del backend:
 *
 *   npm run correo:probar                      (solo la conexión y el usuario)
 *   npm run correo:probar -- persona@correo.cr  (además manda un correo de muestra)
 *
 * El correo de muestra usa el formato de BVA: así se ve cómo llega en Gmail o Outlook.
 */
import 'dotenv/config'
import { renderMail } from '../services/mailTemplates.js'
import { sendMail, verifySmtp } from '../services/mailer.js'

const HINTS: Record<string, string> = {
  EAUTH: 'Usuario o clave incorrectos. En Gmail use una contraseña de aplicación, no la clave normal.',
  ETIMEDOUT: 'No se pudo conectar: la red o el hosting bloquea los puertos SMTP (587/465).',
  ECONNECTION: 'No se pudo conectar: revise SMTP_HOST y SMTP_PORT.',
  ESOCKET: 'Falló la conexión segura: con 465 es TLS directo; con 587, STARTTLS.',
}

async function main(): Promise<void> {
  const to = process.argv[2]
  const server = await verifySmtp()
  console.info(`✔ Conexión SMTP correcta: ${server.user ?? '(sin usuario)'} en ${server.host}:${server.port}`)
  console.info(`  Remitente: ${server.from}`)
  if (!to) return

  const sample = renderMail({
    title: 'Correo de prueba',
    greeting: 'Hola:',
    paragraphs: ['Este es un correo de prueba del sistema de BVA. Si lo está leyendo, el correo saliente quedó bien configurado.'],
    details: [['Servidor', `${server.host}:${server.port}`], ['Remitente', server.from], ['Fecha', new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })]],
  })
  const sent = await sendMail({ to, subject: 'Correo de prueba de BVA', ...sample })
  if (!sent) throw new Error('El servidor no aceptó el correo (vea el mensaje de arriba)')
  console.info(`✔ Correo de prueba enviado a ${to}`)
}

main().catch((error: Error & { code?: string }) => {
  console.error(`✖ ${error.message}`)
  if (error.code && HINTS[error.code]) console.error(`  → ${HINTS[error.code]}`)
  process.exitCode = 1
})
