/**
 * Correos de un pedido nuevo, con el formato de BVA (mailTemplates.ts):
 * - Aviso al negocio: a los dueños y administradores activos de la empresa (menos quien lo registró).
 * - Confirmación al cliente: si el cliente tiene correo.
 * Salen después de responder: un correo que falla nunca deshace ni frena el pedido.
 */
import { Op } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Order, OrderItem, Product } from '../models/commerce.js'
import type { Id } from '../models/shared.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'
import { appUrl, sendMail } from './mailer.js'
import { renderMail, type MailDetail } from './mailTemplates.js'

const PAYMENT_LABELS: Record<string, string> = {
  sinpe: 'SINPE Móvil',
  card: 'Tarjeta',
  cash: 'Efectivo',
  transfer: 'Transferencia',
  other: 'Otro',
}

export type OrderMailData = {
  tenantName: string
  orderNumber: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  items: { name: string; quantity: number; lineTotal: number }[]
  subtotal: number
  tax: number
  total: number
  currency: string
  paymentMethod: string | null
  imageUrl?: string | null
}

const SYMBOLS: Record<string, string> = { CRC: '₡', USD: '$' }

/** Monto como en el sitio: ₡24 000 (miles con espacio; céntimos solo si los hay, con coma). */
export function formatMoney(amount: number, currency: string): string {
  const [whole, cents] = Math.abs(amount).toFixed(2).replace(/\.00$/, '').split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${amount < 0 ? '-' : ''}${SYMBOLS[currency] ?? `${currency} `}${grouped}${cents ? `,${cents}` : ''}`
}

function summary(data: OrderMailData): MailDetail[] {
  const money = (amount: number) => formatMoney(amount, data.currency)
  return [
    ['Pedido', `#${data.orderNumber}`],
    ...data.items.map((item): MailDetail => [`${item.quantity} × ${item.name}`, money(item.lineTotal)]),
    ['Subtotal', money(data.subtotal)],
    ['IVA', data.tax ? money(data.tax) : null],
    ['Total', money(data.total)],
    ['Forma de pago', data.paymentMethod ? (PAYMENT_LABELS[data.paymentMethod] ?? data.paymentMethod) : null],
  ]
}

/** Aviso al negocio: quién pidió, cómo contactarlo y qué pidió. */
export function orderNoticeMail(data: OrderMailData) {
  const subject = `Nuevo pedido #${data.orderNumber}: ${data.customerName}`
  const contact: MailDetail[] = [
    ['Cliente', data.customerName],
    ['Teléfono', data.customerPhone],
    ['Correo', data.customerEmail],
  ]
  return {
    subject,
    ...renderMail({
      title: 'Nuevo pedido',
      paragraphs: [`Entró un pedido nuevo en ${data.tenantName}.`],
      details: [...contact, ...summary(data)],
      imageUrl: data.imageUrl,
      imageAlt: 'Vista previa del pedido',
      action: { label: 'Ver pedidos en el panel', url: `${appUrl}/panel` },
      footer: `Aviso automático de ${data.tenantName}, enviado por BVA Business Solutions.`,
    }),
  }
}

/** Confirmación al cliente de que su pedido se recibió. */
export function orderConfirmationMail(data: OrderMailData) {
  return {
    subject: `Recibimos su pedido #${data.orderNumber}`,
    ...renderMail({
      title: '¡Recibimos su pedido!',
      greeting: `Hola, ${data.customerName}:`,
      paragraphs: [`${data.tenantName} recibió su pedido. Pronto le contactaremos para confirmar los detalles.`],
      details: summary(data),
      imageUrl: data.imageUrl,
      imageAlt: 'Vista previa del pedido',
      closing: ['¡Gracias por su compra!', data.tenantName],
      footer: `Este correo lo envió ${data.tenantName} con BVA Business Solutions. Si no hizo este pedido, ignórelo.`,
    }),
  }
}

/** Datos del pedido para los correos, leídos de la empresa dueña (nunca de otra). */
async function loadOrderMailData(tenantId: Id, orderId: Id): Promise<OrderMailData | null> {
  const [tenant, order] = await Promise.all([
    Tenant.findByPk(tenantId, { attributes: ['name'] }),
    Order.findOne({ where: { id: orderId, tenantId }, include: [{ model: Customer, attributes: ['fullName', 'email', 'phone'] }] }),
  ])
  if (!tenant || !order) return null
  const items = await OrderItem.findAll({ where: { tenantId, orderId }, include: [{ model: Product, attributes: ['name'] }] })
  const customer = (order as Order & { Customer?: Customer }).Customer
  return {
    tenantName: tenant.name,
    orderNumber: order.orderNumber,
    customerName: customer?.fullName ?? 'Cliente',
    customerEmail: customer?.email ?? null,
    customerPhone: customer?.phone ?? null,
    items: items.map((item) => ({
      name: (item as OrderItem & { Product?: Product }).Product?.name ?? 'Producto',
      quantity: item.quantity,
      lineTotal: Math.round(Number(item.unitPrice) * item.quantity * 100) / 100,
    })),
    subtotal: Number(order.subtotal),
    tax: Number(order.tax ?? 0),
    total: Number(order.total),
    currency: order.currency ?? 'CRC',
    paymentMethod: order.paymentMethod ?? null,
  }
}

/** Manda el aviso y la confirmación de un pedido recién creado. Nunca lanza. */
export async function sendOrderMails(tenantId: Id, orderId: Id, createdBy: Id | null): Promise<void> {
  try {
    const data = await loadOrderMailData(tenantId, orderId)
    if (!data) return
    const staff = await User.findAll({
      where: { tenantId, role: ['owner', 'admin'], status: 'active', ...(createdBy ? { id: { [Op.ne]: createdBy } } : {}) },
      attributes: ['email'],
    })
    const notice = orderNoticeMail(data)
    const mails = staff.map((user) => sendMail({ to: user.email, ...notice }))
    if (data.customerEmail) mails.push(sendMail({ to: data.customerEmail, ...orderConfirmationMail(data) }))
    await Promise.all(mails)
  } catch (error) {
    console.error('[correo] no se pudieron preparar los correos del pedido:', (error as Error).message)
  }
}
