/**
 * Crea una empresa de prueba con un usuario dueño y datos realistas en todos los módulos, para ver
 * el panel del cliente funcionando. Solo para desarrollo.
 *
 *   npm run demo
 *
 * Lee DEMO_TENANT_SLUG, DEMO_TENANT_NAME, DEMO_USER_EMAIL, DEMO_USER_PASSWORD y DEMO_USER_NAME del .env.
 * Si la empresa ya existe no hace nada (no duplica ni borra datos).
 */
import type { Transaction } from 'sequelize'
import { sequelize, syncDatabase } from '../config/db.js'
import { MODULE_KEYS } from '../config/modules.js'
import {
  AiAgent,
  Appointment,
  AuditLog,
  Booking,
  Campaign,
  Customer,
  InventoryLog,
  Lead,
  Order,
  OrderItem,
  Product,
  Property,
  Service,
  Staff,
  Subscription,
  SuperAdmin,
  Tenant,
  TenantModule,
  User,
} from '../models/index.js'

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Falta ${name} en el .env`)
  return value
}

const DAY = 86_400_000
/** Fecha y hora a `days` días de hoy (negativo = pasado). */
const at = (days: number, hour = 9, minute = 0) => {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(hour, minute, 0, 0)
  return d
}
const dateOnly = (days: number) => at(days).toISOString().slice(0, 10)
const TAX = 0.13

async function seed(t: Transaction, adminId: number | string) {
  const tx = { transaction: t }
  const tenant = await Tenant.create(
    {
      slug: required('DEMO_TENANT_SLUG'),
      name: process.env.DEMO_TENANT_NAME?.trim() || 'Monteverde Eco Lodge',
      industry: 'tourism',
      primaryColor: '#0F766E',
      status: 'active',
    },
    tx,
  )
  const tenantId = tenant.id
  // Mismo hash y política de contraseña que User.createUser, pero dentro de la transacción.
  const owner = await User.create(
    {
      tenantId,
      email: required('DEMO_USER_EMAIL').toLowerCase(),
      passwordHash: await User.hashPassword(required('DEMO_USER_PASSWORD')),
      fullName: process.env.DEMO_USER_NAME?.trim() || 'Daniela Rojas',
      role: 'owner',
      status: 'active',
    },
    tx,
  )

  // Todos los módulos encendidos por BVA: así se ve el panel completo.
  await TenantModule.bulkCreate(
    MODULE_KEYS.map((moduleKey) => ({ tenantId, moduleKey, enabled: true, updatedBy: adminId })),
    tx,
  )
  // Plan modular con los 6 módulos: llega al tope mensual de ₡69 900 sin IVA (₡79 000 con IVA).
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  const nextMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1)
  await Subscription.create(
    {
      tenantId,
      plan: 'growth',
      status: 'active',
      billingCycle: 'monthly',
      price: '69900',
      currentPeriodStart: monthStart.toISOString().slice(0, 10),
      currentPeriodEnd: nextMonth.toISOString().slice(0, 10),
    },
    tx,
  )

  // ── CRM ──
  const people = [
    ['María Fernández', 'whatsapp'], ['José Pablo Vargas', 'web'], ['Andrea Solano', 'referral'],
    ['Luis Diego Mora', 'walk_in'], ['Sofía Jiménez', 'web'], ['Carlos Quesada', 'whatsapp'],
    ['Valeria Chaves', 'web'], ['Esteban Arias', 'referral'], ['Mariana Castro', 'whatsapp'],
    ['Daniel Ulate', 'web'], ['Paula Brenes', 'walk_in'], ['Kevin Rodríguez', 'web'],
  ] as const
  const customers = await Customer.bulkCreate(
    people.map(([fullName, source], i) => ({
      tenantId,
      fullName,
      source,
      email: `${fullName.split(' ')[0].toLowerCase()}${i}@correo.cr`,
      phone: `8${String(3000000 + i * 1371).padStart(7, '0')}`,
    })),
    { ...tx, validate: true },
  )
  const leads = [
    ['Grupo Universidad Nacional', 'web', 'new', 850000], ['Boda Salazar-Mena', 'instagram', 'contacted', 2400000],
    ['Retiro de yoga Pura Vida', 'facebook', 'qualified', 1600000], ['Familia Hernández', 'whatsapp', 'won', 420000],
    ['Agencia TravelCR', 'referral', 'qualified', 3100000], ['Pareja luna de miel', 'instagram', 'new', 380000],
    ['Colegio Saint Mary', 'web', 'lost', 900000], ['Empresa TechNova', 'referral', 'contacted', 1250000],
    ['Club de aves Costa Rica', 'facebook', 'won', 640000],
  ] as const
  await Lead.bulkCreate(
    leads.map(([fullName, source, status, value]) => ({
      tenantId,
      fullName,
      source,
      status,
      estimatedValue: String(value),
      assignedTo: owner.id,
    })),
    { ...tx, validate: true },
  )

  // ── Citas (tours y spa) ──
  const services = await Service.bulkCreate(
    [
      { tenantId, name: 'Masaje relajante', durationMin: 60, price: '28000' },
      { tenantId, name: 'Tour nocturno guiado', durationMin: 120, price: '22000' },
      { tenantId, name: 'Tour de café y chocolate', durationMin: 90, price: '18000' },
    ],
    { ...tx, validate: true },
  )
  const staff = await Staff.bulkCreate(
    [
      { tenantId, fullName: 'Ana Lucía Mena', specialty: 'Terapeuta de spa' },
      { tenantId, fullName: 'Jorge Villalobos', specialty: 'Guía naturalista' },
      { tenantId, fullName: 'Rebeca Soto', specialty: 'Guía de café' },
    ],
    { ...tx, validate: true },
  )
  const slots = [-12, -9, -6, -4, -2, -1, 0, 0, 1, 2, 3, 5, 7, 9, 12]
  await Appointment.bulkCreate(
    slots.map((days, i) => {
      const s = i % services.length
      const startsAt = at(days, 9 + (i % 4) * 2)
      return {
        tenantId,
        customerId: customers[i % customers.length].id,
        serviceId: services[s].id,
        staffId: staff[s].id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + services[s].durationMin * 60_000),
        price: services[s].price,
        status: days < 0 ? (i === 3 ? 'no_show' : 'completed') : days === 0 || i % 2 ? 'confirmed' : 'scheduled',
      } as const
    }),
    { ...tx, validate: true },
  )

  // ── Turismo ──
  const properties = await Property.bulkCreate(
    [
      { tenantId, name: 'Cabaña Quetzal', type: 'cabin', capacity: 4, basePrice: '65000' },
      { tenantId, name: 'Cabaña Colibrí', type: 'cabin', capacity: 2, basePrice: '48000' },
      { tenantId, name: 'Habitación Bosque Nuboso', type: 'room', capacity: 2, basePrice: '38000' },
      { tenantId, name: 'Villa Mirador', type: 'villa', capacity: 8, basePrice: '120000' },
    ],
    { ...tx, validate: true },
  )
  const stays = [
    [-20, 2, 'checked_out', 'booking'], [-14, 3, 'checked_out', 'direct'], [-8, 2, 'checked_out', 'airbnb'],
    [-2, 4, 'checked_in', 'web'], [-1, 2, 'checked_in', 'whatsapp'], [2, 3, 'confirmed', 'booking'],
    [4, 2, 'confirmed', 'web'], [6, 5, 'pending', 'whatsapp'], [10, 2, 'confirmed', 'airbnb'],
    [15, 3, 'pending', 'direct'], [18, 2, 'cancelled', 'booking'],
  ] as const
  await Booking.bulkCreate(
    stays.map(([from, nights, status, channel], i) => {
      const property = properties[i % properties.length]
      return {
        tenantId,
        propertyId: property.id,
        customerId: customers[(i + 3) % customers.length].id,
        checkIn: dateOnly(from),
        checkOut: dateOnly(from + nights),
        guests: Math.min(property.capacity, 2 + (i % 3)),
        status,
        channel,
        totalAmount: String(Number(property.basePrice) * nights),
      }
    }),
    { ...tx, validate: true },
  )

  // ── Comercio (tienda del lodge) ──
  const catalog = [
    ['CAF-001', 'Café de Monteverde 340 g', 6500, 40], ['CAF-002', 'Café en grano 1 kg', 16500, 12],
    ['CHO-001', 'Chocolate artesanal 70 %', 4200, 25], ['MIE-001', 'Miel de bosque 500 g', 5800, 9],
    ['ART-001', 'Colibrí tallado en madera', 12000, 6], ['CAM-001', 'Camiseta Monteverde', 9500, 18],
  ] as const
  const products = await Product.bulkCreate(
    catalog.map(([sku, name, price, stock]) => ({ tenantId, sku, name, price: String(price), stock })),
    { ...tx, validate: true },
  )
  const sales = [
    [-25, 'delivered', 'sinpe', [[0, 2], [2, 3]]], [-18, 'delivered', 'card', [[1, 1]]],
    [-11, 'delivered', 'sinpe', [[3, 2], [4, 1]]], [-6, 'shipped', 'card', [[0, 4]]],
    [-3, 'paid', 'sinpe', [[5, 2], [2, 2]]], [-2, 'paid', 'transfer', [[1, 2], [3, 3]]],
    [-1, 'pending', null, [[4, 2]]], [0, 'pending', null, [[0, 1], [5, 1]]], [-9, 'cancelled', null, [[2, 1]]],
  ] as const
  for (const [index, [days, status, paymentMethod, items]] of sales.entries()) {
    const lines = items.map(([p, quantity]) => ({ product: products[p], quantity }))
    const subtotal = lines.reduce((sum, l) => sum + Number(l.product.price) * l.quantity, 0)
    const tax = Math.round(subtotal * TAX)
    const paid = status !== 'pending' && status !== 'cancelled'
    const order = await Order.create(
      {
        tenantId,
        customerId: customers[(index * 5) % customers.length].id,
        orderNumber: `MEL-${String(1001 + index)}`,
        status,
        subtotal: String(subtotal),
        tax: String(tax),
        total: String(subtotal + tax),
        paymentMethod,
        paidAt: paid ? at(days, 14) : null,
      },
      tx,
    )
    order.set('createdAt', at(days, 13), { raw: true })
    await order.save({ ...tx, silent: true })
    await OrderItem.bulkCreate(
      lines.map((l) => ({ tenantId, orderId: order.id, productId: l.product.id, quantity: l.quantity, unitPrice: l.product.price })),
      tx,
    )
    if (status === 'cancelled') continue
    // Cada venta descuenta existencias y deja su movimiento en el kardex.
    for (const l of lines) {
      l.product.stock -= l.quantity
      await l.product.save(tx)
      await InventoryLog.create(
        { tenantId, productId: l.product.id, orderId: order.id, userId: owner.id, changeQty: -l.quantity, stockAfter: l.product.stock, reason: 'sale' },
        tx,
      )
    }
  }

  // ── Promociones y agente de IA (los crea BVA) ──
  await Campaign.bulkCreate(
    [
      {
        tenantId, kind: 'promotion', title: 'Temporada verde: 20 % en cabañas', discountPercent: 20,
        description: 'Descuento en noches de domingo a jueves.', startsAt: at(-10), endsAt: at(20), status: 'active', createdBy: adminId,
      },
      {
        tenantId, kind: 'campaign', title: 'Tour de café gratis en estadías de 3 noches',
        startsAt: at(12), endsAt: at(45), status: 'active', createdBy: adminId,
      },
      {
        tenantId, kind: 'promotion', title: 'Black Friday: 15 % en la tienda', discountPercent: 15,
        startsAt: at(-40), endsAt: at(-33), status: 'active', createdBy: adminId,
      },
    ],
    { ...tx, validate: true },
  )
  await AiAgent.create(
    {
      tenantId,
      name: 'Asistente de reservas por WhatsApp',
      description: 'Responde disponibilidad y precios de las cabañas y toma los datos de la reserva.',
      provider: 'anthropic',
      model: 'claude-sonnet-5-5',
      systemPrompt: 'Usted atiende a los huéspedes de Monteverde Eco Lodge. Trate siempre de usted.',
      credentialRef: 'ANTHROPIC_API_KEY',
      status: 'active',
      createdBy: adminId,
    },
    tx,
  )
  return tenant
}

async function main(): Promise<void> {
  await syncDatabase()
  const slug = required('DEMO_TENANT_SLUG')
  if (await Tenant.findOne({ where: { slug } })) {
    console.log(`La empresa de prueba "${slug}" ya existe; no se cambió nada.`)
    return
  }
  const admin = await SuperAdmin.findOne({ order: [['id', 'ASC']] })
  if (!admin) throw new Error('Primero cree el super administrador (npm run admin -- create ...)')
  const tenant = await sequelize.transaction((t) => seed(t, admin.id))
  await AuditLog.record(
    { actorKind: 'system', actorId: null, actorLabel: 'cli', ip: null, userAgent: null },
    { action: 'demo.seed', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id },
  )
  console.log(`Empresa de prueba creada: ${tenant.name} (${tenant.slug})`)
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
