import nodemailer, { type Transporter } from 'nodemailer'
import { config } from '../config/env.js'
import { plainTextHtml } from './mailTemplates.js'

/**
 * Correo saliente de la plataforma. Siempre lleva texto plano; el HTML sale del formato de BVA
 * (mailTemplates.ts), que escapa cada dato. Sin `html`, se arma a partir del texto.
 */
export type Mail = { to: string; subject: string; text: string; html?: string }

type SmtpSettings = { host: string; port: number; user: string | null; pass: string | null; from: string }

/** Lee el SMTP del entorno. Sin SMTP_HOST no hay transporte (en desarrollo el correo va a la consola). */
function readSmtp(env: NodeJS.ProcessEnv = process.env): SmtpSettings | null {
  const host = env.SMTP_HOST?.trim()
  if (!host) return null
  const port = Number(env.SMTP_PORT ?? 587)
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('SMTP_PORT debe ser un puerto válido')
  const from = env.MAIL_FROM?.trim()
  if (!from) throw new Error('Falta MAIL_FROM (remitente de los correos)')
  return { host, port, user: env.SMTP_USER?.trim() || null, pass: env.SMTP_PASS || null, from }
}

const smtp = readSmtp()

/** URL pública de la web (para los enlaces de los correos). Por defecto, el primer origen de CORS. */
export const appUrl = (process.env.APP_URL?.trim() || config.corsOrigins[0] || 'http://localhost:5173').replace(/\/+$/, '')

let transporter: Transporter | null = null
function getTransporter(settings: SmtpSettings): Transporter {
  transporter ??= nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    // 465 = TLS directo; los demás puertos exigen STARTTLS.
    secure: settings.port === 465,
    requireTLS: settings.port !== 465,
    auth: settings.user ? { user: settings.user, pass: settings.pass ?? '' } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  })
  return transporter
}

/** Correos enviados sin SMTP en desarrollo y pruebas (los últimos 50). En producción queda vacío. */
export const devOutbox: Mail[] = []

/**
 * Envía un correo. Nunca lanza: devuelve false si no se pudo (la acción que lo pidió ya quedó hecha).
 * Sin SMTP: en desarrollo lo escribe en la consola (con el enlace); en producción no se registra nada.
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  if (!smtp) {
    if (config.isProduction) {
      console.error('[correo] SMTP no configurado: no se envió el correo')
      return false
    }
    devOutbox.push(mail)
    if (devOutbox.length > 50) devOutbox.shift()
    if (process.env.MAIL_LOG !== 'off') console.info(`[correo de desarrollo] Para: ${mail.to}\nAsunto: ${mail.subject}\n${mail.text}\n`)
    return true
  }
  try {
    await getTransporter(smtp).sendMail({
      from: smtp.from, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html ?? plainTextHtml(mail.subject, mail.text),
    })
    return true
  } catch (error) {
    console.error('[correo] no se pudo enviar:', (error as Error).message)
    return false
  }
}
