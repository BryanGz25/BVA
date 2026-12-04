/**
 * Datos de ejemplo de los módulos para una empresa de la demo. Cada grupo se crea solo si la
 * empresa todavía no tiene ninguno de ese tipo (idempotente) y en una sola transacción.
 */
import type { Transaction } from 'sequelize'
import {
  Appointment, Booking, Customer, Dispatch, Driver, InventoryLog, Lead, Order, OrderItem, PlatformNote, Product,
  Property, Receivable, Service, SocialPost, Staff, Subscription, SubscriptionPayment, Tenant, User, Vehicle,
} from '../models/index.js'
import type { ModuleKey } from '../config/modules.js'
import type { Id } from '../models/shared.js'
import { addCycle } from '../services/billingService.js'
import { modularMonthly } from '../config/pricing.js'

const DAY_MS = 86_400_000
const day = (offset: number, now: Date) => new Date(now.getTime() + offset * DAY_MS).toISOString().slice(0, 10)
/** Una hora fija (UTC) de un día relativo a hoy: 15:00 UTC son las 9 a. m. en Costa Rica. */
const at = (offset: number, hour: number, now: Date) => new Date(`${day(offset, now)}T${String(hour).padStart(2, '0')}:00:00Z`)

type Context = { tenantId: Id; slug: string; modules: readonly ModuleKey[]; now: Date; transaction: Transaction }

async function customers({ tenantId, slug, transaction }: Context): Promise<void> {
  const people = [['María Solano Rojas', 'maria'], ['José Pérez Mora', 'jose'], ['Sofía Chaves León', 'sofia']] as const
  for (const [i, [fullName, user]] of people.entries()) {
    await Customer.create(
      { tenantId, fullName, email: `${user}@${slug}.ejemplo.cr`, phone: `+5068000000${i + 1}`, source: 'web' },
      { transaction },
    )
  }
}

async function leads({ tenantId, slug, transaction }: Context): Promise<void> {
  await Lead.create({ tenantId, fullName: 'Andrea Ulate', email: `andrea@${slug}.ejemplo.cr`, status: 'new', estimatedValue: '45000.00' }, { transaction })
  await Lead.create({ tenantId, fullName: 'Marco Jiménez', phone: '+50680000009', source: 'whatsapp', status: 'contacted' }, { transaction })
}

async function firstCustomers({ tenantId, transaction }: Context): Promise<Customer[]> {
  return Customer.findAll({ where: { tenantId }, order: [['id', 'ASC']], limit: 3, transaction })
}

async function agenda(ctx: Context): Promise<void> {
  const { tenantId, now, transaction } = ctx
  const people = await firstCustomers(ctx)
  const cleaning = await Service.create({ tenantId, name: 'Limpieza dental', durationMin: 45, price: '25000.00' }, { transaction })
  await Service.create({ tenantId, name: 'Valoración', durationMin: 30, price: '15000.00' }, { transaction })
  const staff = await Staff.create({ tenantId, fullName: 'Dra. Elena Vargas', specialty: 'Odontología' }, { transaction })
  for (const [i, customer] of people.entries()) {
    const startsAt = at(i + 1, 15, now)
    await Appointment.create(
      {
        tenantId, customerId: customer.id, serviceId: cleaning.id, staffId: staff.id, startsAt,
        endsAt: new Date(startsAt.getTime() + 45 * 60_000), price: '25000.00', status: i === 0 ? 'confirmed' : 'scheduled',
      },
      { transaction },
    )
  }
}

async function tourism(ctx: Context): Promise<void> {
  const { tenantId, now, transaction } = ctx
  const [first, second] = await firstCustomers(ctx)
  const cabin = await Property.create({ tenantId, name: 'Cabaña del Bosque', type: 'cabin', capacity: 4, basePrice: '55000.00' }, { transaction })
  const room = await Property.create({ tenantId, name: 'Habitación Colibrí', type: 'room', capacity: 2, basePrice: '35000.00' }, { transaction })
  if (!first || !second) return
  await Booking.create(
    { tenantId, propertyId: cabin.id, customerId: first.id, checkIn: day(3, now), checkOut: day(5, now), guests: 3, status: 'confirmed', totalAmount: '110000.00' },
    { transaction },
  )
  await Booking.create(
    { tenantId, propertyId: room.id, customerId: second.id, checkIn: day(10, now), checkOut: day(13, now), guests: 2, totalAmount: '105000.00' },
    { transaction },
  )
}

async function commerce(ctx: Context): Promise<void> {
  const { tenantId, now, transaction } = ctx
  const [buyer, debtor] = await firstCustomers(ctx)
  const catalog = [['CAF-250', 'Café en grano 250 g', '3500.00', 40], ['CAF-1KG', 'Café en grano 1 kg', '12000.00', 18], ['TAZ-01', 'Taza de cerámica', '5000.00', 3]] as const
  const products: Product[] = []
  for (const [sku, name, price, stock] of catalog) {
    const product = await Product.create({ tenantId, sku, name, price, stock }, { transaction })
    await InventoryLog.create({ tenantId, productId: product.id, changeQty: stock, stockAfter: stock, reason: 'purchase', note: 'Inventario inicial' }, { transaction })
    products.push(product)
  }
  const first = products[0]
  if (!buyer || !debtor || !first) return
  // Pedido pagado: dos bolsas de café con su salida de inventario.
  const order = await Order.create(
    { tenantId, customerId: buyer.id, orderNumber: 'DEMO-0001', status: 'paid', subtotal: '7000.00', tax: '910.00', total: '7910.00', paymentMethod: 'sinpe', paidAt: now },
    { transaction },
  )
  await OrderItem.create({ tenantId, orderId: order.id, productId: first.id, quantity: 2, unitPrice: '3500.00' }, { transaction })
  await first.update({ stock: first.stock - 2 }, { transaction })
  await InventoryLog.create({ tenantId, productId: first.id, orderId: order.id, changeQty: -2, stockAfter: first.stock, reason: 'sale' }, { transaction })
  await Receivable.create({ tenantId, customerId: debtor.id, number: 'FAC-DEMO-1', issuedAt: day(-45, now), dueDate: day(-15, now), amount: '84000.00' }, { transaction })
  await Receivable.create(
    { tenantId, customerId: buyer.id, number: 'FAC-DEMO-2', issuedAt: day(-5, now), dueDate: day(25, now), amount: '60000.00', paidAmount: '20000.00', status: 'partial' },
    { transaction },
  )
  const vehicle = await Vehicle.create({ tenantId, plate: 'CL-000001', name: 'Camión repartidor', capacityKg: 1500 }, { transaction })
  const driver = await Driver.create({ tenantId, fullName: 'Luis Campos', phone: '+50680000010', licenseExpiresAt: day(400, now) }, { transaction })
  await Dispatch.create(
    { tenantId, customerId: buyer.id, orderId: order.id, reference: 'ENT-DEMO-1', destination: 'San José centro', zone: 'Centro', scheduledFor: at(1, 16, now), vehicleId: vehicle.id, driverId: driver.id, status: 'assigned', weightKg: 1 },
    { transaction },
  )
}

async function social(ctx: Context): Promise<void> {
  const { tenantId, now, transaction } = ctx
  const owner = await User.findOne({ where: { tenantId, role: 'owner' }, transaction })
  if (!owner) return
  await SocialPost.create({ tenantId, createdBy: owner.id, network: 'instagram', title: 'Idea de la semana', body: 'Borrador de ejemplo para sus redes.' }, { transaction })
  await SocialPost.create(
    { tenantId, createdBy: owner.id, network: 'facebook', title: 'Promoción de temporada', body: 'Publicación de ejemplo ya aprobada.', status: 'approved', approvedBy: owner.id, approvedAt: now, scheduledFor: at(7, 18, now) },
    { transaction },
  )
}

/** Suscripción de ejemplo con la mensualidad que el sitio cotiza para esos módulos (con IVA). */
async function billing({ tenantId, modules, now, transaction }: Context): Promise<void> {
  const tenant = await Tenant.findByPk(tenantId, { transaction })
  const trial = tenant?.status === 'trial'
  const start = day(-10, now)
  const price = modularMonthly(modules).toFixed(2)
  const subscription = await Subscription.create(
    { tenantId, plan: 'growth', status: trial ? 'trialing' : 'active', price, currentPeriodStart: start, currentPeriodEnd: addCycle(start, 'monthly') },
    { transaction },
  )
  if (trial) return
  await SubscriptionPayment.create(
    { tenantId, subscriptionId: subscription.id, amount: price, method: 'sinpe', paidOn: start, reference: 'DEMO-0001' },
    { transaction },
  )
}

async function notes({ tenantId, transaction }: Context): Promise<void> {
  await PlatformNote.create({ tenantId, body: 'Nota de ejemplo: programar una llamada de seguimiento.' }, { transaction })
}

type Group = { model: { count(options: object): Promise<number> }; needs: ModuleKey[] | null; create: (ctx: Context) => Promise<void> }

/** El orden importa: primero los clientes, que usan los demás módulos. */
const GROUPS: Group[] = [
  { model: Customer, needs: ['crm', 'appointments', 'tourism', 'commerce'], create: customers },
  { model: Lead, needs: ['crm'], create: leads },
  { model: Service, needs: ['appointments'], create: agenda },
  { model: Property, needs: ['tourism'], create: tourism },
  { model: Product, needs: ['commerce'], create: commerce },
  { model: SocialPost, needs: ['campaigns'], create: social },
  { model: Subscription, needs: null, create: billing },
  { model: PlatformNote, needs: null, create: notes },
]

export async function seedSamples(tenant: Tenant, modules: readonly ModuleKey[], now = new Date()): Promise<void> {
  const sequelize = Tenant.sequelize!
  for (const group of GROUPS) {
    if (group.needs && !group.needs.some((key) => modules.includes(key))) continue
    await sequelize.transaction(async (transaction) => {
      if ((await group.model.count({ where: { tenantId: tenant.id }, transaction })) > 0) return
      await group.create({ tenantId: tenant.id, slug: tenant.slug, modules, now, transaction })
    })
  }
}
