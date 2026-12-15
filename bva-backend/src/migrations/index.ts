import { DataTypes, Model, type QueryInterface, type Sequelize } from 'sequelize'
import { DeletionRequest, ReceivedInvoice, SecurityBlock } from '../models/index.js'
import { USER_AREAS } from '../models/User.js'
import { WAHA_SENDERS, WahaRule } from '../models/waha.js'
import { DispatchStop } from '../models/logistics.js'
import { AGENT_RUN_TRIGGERS, LICENSE_SOURCES } from '../models/agents.js'
import { GATEWAYS } from '../models/agentCommerce.js'
import { PAYMENT_METHODS } from '../models/billing.js'
import { AGENT_ACTIONS } from '../models/agentWork.js'

/**
 * Migraciones versionadas. `sequelize.sync()` crea tablas que faltan pero nunca altera las que ya
 * existen: cada cambio de columnas o índices va aquí, con el ORM (queryInterface), sin SQL a mano.
 * Cada paso comprueba antes de actuar, así que repetirlo no rompe nada.
 *
 * Para cambiar el esquema: edite el modelo y agregue una migración al final de la lista.
 */
export type Migration = { id: string; up: (queryInterface: QueryInterface) => Promise<void> }

async function hasTable(q: QueryInterface, table: string): Promise<boolean> {
  const tables = (await q.showAllTables()) as unknown[]
  return tables.map((t) => (typeof t === 'string' ? t : (t as { tableName: string }).tableName)).includes(table)
}

async function addColumn(q: QueryInterface, table: string, column: string, spec: Parameters<QueryInterface['addColumn']>[2]): Promise<void> {
  if (!(await hasTable(q, table))) return
  if (!(column in (await q.describeTable(table)))) await q.addColumn(table, column, spec)
}

/**
 * Agrega valores a una columna ENUM. Solo MySQL guarda la lista en la columna; en otras bases el tipo
 * es texto y no hace falta. No hace nada si la columna ya admite `required`.
 */
async function widenEnum(q: QueryInterface, table: string, column: string, values: readonly string[], required: string, allowNull = false): Promise<void> {
  if (!(await hasTable(q, table))) return
  const current = (await q.describeTable(table))[column]
  if (current && current.type.toLowerCase().startsWith('enum(') && !current.type.includes(`'${required}'`)) {
    await q.changeColumn(table, column, { type: DataTypes.ENUM(...values), allowNull })
  }
}

async function addIndex(q: QueryInterface, table: string, name: string, fields: string[], unique = false): Promise<void> {
  if (!(await hasTable(q, table))) return
  const indexes = (await q.showIndex(table)) as { name: string }[]
  if (!indexes.some((index) => index.name === name)) await q.addIndex(table, fields, { name, unique })
}

export const MIGRATIONS: readonly Migration[] = [
  {
    id: '2026-12-01-01-area-y-empresa-plataforma',
    up: async (q) => {
      await addColumn(q, 'users', 'area', { type: DataTypes.ENUM(...USER_AREAS), allowNull: true, defaultValue: null })
      await addColumn(q, 'tenants', 'is_platform', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false })
      await addIndex(q, 'agent_tokens', 'ix_agent_tokens_creator', ['created_by', 'revoked_at'])
    },
  },
  {
    id: '2026-12-01-02-bloqueos-y-bajas-unicos',
    up: async (q) => {
      await addColumn(q, 'security_blocks', 'active_key', { type: DataTypes.STRING(80), allowNull: true })
      if (await hasTable(q, 'security_blocks')) {
        // Solo el primer bloqueo activo de cada IP o cuenta recibe la clave (los repetidos quedan sin ella).
        const used = new Set<string>()
        for (const block of await SecurityBlock.findAll({ where: { releasedAt: null }, order: [['id', 'ASC']] })) {
          const key = block.kind === 'ip' ? `ip:${block.ip}` : `user:${block.subjectKind}:${block.subjectId}`
          if (!used.has(key)) await block.update({ activeKey: key })
          used.add(key)
        }
      }
      await addIndex(q, 'security_blocks', 'uq_security_blocks_active_key', ['active_key'], true)

      await addColumn(q, 'deletion_requests', 'pending_user_id', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      if (await hasTable(q, 'deletion_requests')) {
        const used = new Set<string>()
        for (const request of await DeletionRequest.findAll({ where: { status: 'pending' }, order: [['id', 'ASC']] })) {
          const userId = String(request.userId)
          if (!used.has(userId)) await request.update({ pendingUserId: request.userId })
          used.add(userId)
        }
      }
      await addIndex(q, 'deletion_requests', 'uq_deletion_pending_user', ['pending_user_id'], true)
    },
  },
  {
    // Las licencias que ya existían quedan como manuales: siguen valiendo, ahora con cupo.
    id: '2026-12-01-03-licencias-pagadas',
    up: async (q) => {
      await addColumn(q, 'agent_licenses', 'source', { type: DataTypes.ENUM(...LICENSE_SOURCES), allowNull: false, defaultValue: 'manual' })
      await addColumn(q, 'agent_licenses', 'subscription_id', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      await addColumn(q, 'agent_licenses', 'suspended_at', { type: DataTypes.DATE(3), allowNull: true })
      await addIndex(q, 'agent_licenses', 'ix_agent_license_subscription', ['subscription_id'])
    },
  },
  {
    id: '2026-12-02-01-crm-responsables',
    up: async (q) => {
      await addColumn(q, 'customers', 'created_by', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, defaultValue: null })
      await addIndex(q, 'customers', 'ix_customers_creator', ['tenant_id', 'created_by'])
      for (const table of ['appointments', 'bookings', 'orders']) {
        await addColumn(q, table, 'assigned_to', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      }
    },
  },
  {
    id: '2026-12-02-02-waha-reglas',
    // En una base vacía aún no existe `tenants`: el sync() final crea la tabla en orden.
    up: async (q) => { if (await hasTable(q, 'tenants')) await WahaRule.sync() },
  },
  {
    id: '2026-12-02-02-logistica-paradas',
    up: async (q) => {
      await addColumn(q, 'dispatches', 'assigned_to', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      await addIndex(q, 'dispatches', 'ix_dispatch_assignee', ['tenant_id', 'assigned_to'])
      if (await hasTable(q, 'dispatches')) await DispatchStop.sync()
    },
  },
  {
    // Facturas del buzón de BVA (n8n) en su propia tabla, sin duplicados por id de aviso.
    // En una base vacía aún no existe `super_admins`: el sync() final crea la tabla en orden.
    id: '2026-12-04-01-facturas-recibidas',
    up: async (q) => { if (await hasTable(q, 'super_admins')) await ReceivedInvoice.sync() },
  },
  {
    // Bandeja de WhatsApp: quién marcó atendido un mensaje que el bot no respondió, y cuándo.
    id: '2026-12-04-02-whatsapp-atendidos',
    up: async (q) => {
      await addColumn(q, 'waha_messages', 'handled_at', { type: DataTypes.DATE(3), allowNull: true })
      await addColumn(q, 'waha_messages', 'handled_by', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      await addIndex(q, 'waha_messages', 'ix_waha_tenant_handled', ['tenant_id', 'handled_at'])
    },
  },
  {
    // Vista de chats: mensajes que salen (bot, panel o teléfono), nombre del contacto y quién envió.
    id: '2026-12-08-01-whatsapp-conversaciones',
    up: async (q) => {
      await addColumn(q, 'waha_messages', 'direction', { type: DataTypes.ENUM('in', 'out'), allowNull: false, defaultValue: 'in' })
      await addColumn(q, 'waha_messages', 'sender', { type: DataTypes.ENUM(...WAHA_SENDERS), allowNull: false, defaultValue: 'customer' })
      await addColumn(q, 'waha_messages', 'contact_name', { type: DataTypes.STRING(80), allowNull: true })
      await addColumn(q, 'waha_messages', 'sent_by', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      await addIndex(q, 'waha_messages', 'ix_waha_chat', ['tenant_id', 'chat_id', 'id'])
    },
  },
  {
    // Segundo factor del super administrador (app autenticadora) y vínculo de Google de los usuarios.
    // Las tablas nuevas (login_challenges, oauth_flows, mfa_recovery_codes) las crea sync().
    id: '2026-12-09-01-mfa-y-google',
    up: async (q) => {
      await addColumn(q, 'super_admins', 'totp_secret_sealed', { type: DataTypes.TEXT, allowNull: true })
      await addColumn(q, 'super_admins', 'totp_enabled_at', { type: DataTypes.DATE(3), allowNull: true })
      await addColumn(q, 'super_admins', 'totp_last_step', { type: DataTypes.BIGINT, allowNull: true })
      await addColumn(q, 'users', 'google_sub', { type: DataTypes.STRING(64), allowNull: true, defaultValue: null })
      await addIndex(q, 'users', 'ix_users_google_sub', ['google_sub'])
    },
  },
  {
    id: '2026-12-10-01-origen-whatsapp',
    up: async (q) => {
      // Las respuestas del bot de WhatsApp dejan de anotarse como «token»: amplía la lista de orígenes.
      if (!(await hasTable(q, 'agent_runs'))) return
      const column = (await q.describeTable('agent_runs')).trigger
      // Solo MySQL guarda la lista en la columna (ENUM); en otras bases el tipo es texto y no hace falta.
      if (column && column.type.toLowerCase().startsWith('enum(') && !column.type.includes('whatsapp')) {
        await q.changeColumn('agent_runs', 'trigger', { type: DataTypes.ENUM(...AGENT_RUN_TRIGGERS), allowNull: false })
      }
    },
  },
  {
    // Ficha de la empresa en el panel de BVA: datos legales y de cobro, y el motivo de su estado.
    id: '2026-12-09-01-empresa-datos-legales',
    up: async (q) => {
      await addColumn(q, 'tenants', 'legal_name', { type: DataTypes.STRING(150), allowNull: true })
      await addColumn(q, 'tenants', 'legal_id', { type: DataTypes.STRING(30), allowNull: true })
      await addColumn(q, 'tenants', 'phone', { type: DataTypes.STRING(30), allowNull: true })
      await addColumn(q, 'tenants', 'billing_email', { type: DataTypes.STRING(254), allowNull: true })
      await addColumn(q, 'tenants', 'address', { type: DataTypes.STRING(300), allowNull: true })
      await addColumn(q, 'tenants', 'status_reason', { type: DataTypes.STRING(300), allowNull: true })
    },
  },
  {
    // Equipo de BVA: rol de cada administrador (el segundo factor es el de 2026-12-09-01-mfa-y-google).
    id: '2026-12-09-02-equipo-roles-2fa',
    up: async (q) => {
      await addColumn(q, 'super_admins', 'admin_role', {
        type: DataTypes.ENUM('owner', 'support', 'finance', 'readonly'),
        allowNull: false,
        defaultValue: 'owner',
      })
    },
  },
  {
    // Decoración de temporada de la página de cada empresa (apagada hasta que la elija).
    id: '2026-12-10-01-decoracion',
    up: async (q) => {
      await addColumn(q, 'tenants', 'decor', { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'off' })
    },
  },
  {
    // Lo que entendió la IA de cada mensaje de WhatsApp: intención, motivo si quedó para una persona y su borrador.
    id: '2026-12-11-01-whatsapp-detalle-ia',
    up: async (q) => {
      await addColumn(q, 'waha_messages', 'intent', { type: DataTypes.STRING(20), allowNull: true })
      await addColumn(q, 'waha_messages', 'bot_note', { type: DataTypes.STRING(300), allowNull: true })
      await addColumn(q, 'waha_messages', 'suggested_reply', { type: DataTypes.TEXT, allowNull: true })
    },
  },
  {
    // PayPal como segunda pasarela (agentes y plan): nuevo valor en las listas y el monto en dólares.
    id: '2026-12-11-02-paypal',
    up: async (q) => {
      for (const table of ['agent_orders', 'agent_subscriptions', 'agent_payments', 'payment_events', 'payment_customers']) {
        await widenEnum(q, table, 'provider', GATEWAYS, 'paypal')
      }
      await widenEnum(q, 'subscription_payments', 'method', PAYMENT_METHODS, 'paypal')
      await addColumn(q, 'agent_orders', 'charge_amount', { type: DataTypes.DECIMAL(12, 2), allowNull: true })
      await addColumn(q, 'agent_orders', 'charge_currency', { type: DataTypes.CHAR(3), allowNull: true })
    },
  },
  {
    // Ejecuciones que hace el horario de cada agente (trabajo automático).
    id: '2026-12-14-02-agentes-automaticos',
    up: async (q) => {
      await widenEnum(q, 'agent_runs', 'trigger', AGENT_RUN_TRIGGERS, 'schedule')
    },
  },
  {
    // RR. HH. calcula aguinaldo y vacaciones con el salario y la fecha de ingreso del personal.
    id: '2026-12-14-03-personal-salario',
    up: async (q) => {
      await addColumn(q, 'staff', 'monthly_salary', { type: DataTypes.DECIMAL(14, 2), allowNull: true })
      await addColumn(q, 'staff', 'hired_on', { type: DataTypes.DATEONLY, allowNull: true })
    },
  },
  {
    // Proveedor (solo el host) y modelo de cada ejecución, para comparar proveedores en la bitácora.
    // Nullable: las ejecuciones anteriores quedan sin dato.
    id: '2026-12-15-01-agentes-proveedor-modelo',
    up: async (q) => {
      await addColumn(q, 'agent_runs', 'provider', { type: DataTypes.STRING(100), allowNull: true })
      await addColumn(q, 'agent_runs', 'model', { type: DataTypes.STRING(100), allowNull: true })
    },
  },
  {
    // «revisar» por aprobación (diseño) o por verificación fallida. Nullable: las anteriores se deducen.
    id: '2026-12-15-02-agentes-tipo-revision',
    up: async (q) => {
      await addColumn(q, 'agent_runs', 'review_kind', { type: DataTypes.STRING(20), allowNull: true })
    },
  },
  {
    // Cuándo se pausó el bot en un chat: la pausa automática vence. Sin valor (filas viejas) cuenta updated_at.
    id: '2026-12-15-03-whatsapp-pausa-vence',
    up: async (q) => {
      await addColumn(q, 'waha_chats', 'paused_at', { type: DataTypes.DATE(3), allowNull: true })
    },
  },
  {
    // Citas que agenda la IA: «por aprobar» (hasta cuándo guardan el hueco) y por dónde llegaron.
    id: '2026-12-15-04-citas-agendadas-por-ia',
    up: async (q) => {
      await addColumn(q, 'appointments', 'approval_until', { type: DataTypes.DATE(3), allowNull: true })
      await addColumn(q, 'appointments', 'booked_via', { type: DataTypes.STRING(20), allowNull: true })
    },
  },
  {
    // Acciones que hace solo el agente (agendar, mover, cancelar, registrar un prospecto): sin persona.
    id: '2026-12-15-05-acciones-del-agente',
    up: async (q) => {
      await widenEnum(q, 'agent_run_actions', 'action', AGENT_ACTIONS, 'appointment_booked')
      if (await hasTable(q, 'agent_run_actions')) {
        const userId = (await q.describeTable('agent_run_actions')).user_id
        if (userId && !userId.allowNull) await q.changeColumn('agent_run_actions', 'user_id', { type: DataTypes.BIGINT.UNSIGNED, allowNull: true })
      }
    },
  },
  {
    // Valor de los agentes por mes: empresas de prueba (nullable, sin valor por defecto) e índices para
    // contar por empresa, tipo y fecha sin recorrer tablas enteras. Solo agrega.
    id: '2026-12-16-01-valor-de-agentes',
    up: async (q) => {
      await addColumn(q, 'tenants', 'is_test', { type: DataTypes.BOOLEAN, allowNull: true })
      await addIndex(q, 'agent_run_actions', 'ix_agent_run_action_month', ['tenant_id', 'action', 'created_at'])
      await addIndex(q, 'agent_follow_ups', 'ix_agent_follow_ups_month', ['tenant_id', 'agent_code', 'resolved_at'])
      await addIndex(q, 'waha_messages', 'ix_waha_tenant_created', ['tenant_id', 'created_at'])
      await addIndex(q, 'audit_logs', 'ix_audit_tenant_action', ['tenant_id', 'action', 'created_at'])
    },
  },
]

class SchemaMigration extends Model {
  declare id: string
}

function migrationLog(sequelize: Sequelize): typeof SchemaMigration {
  SchemaMigration.init(
    { id: { type: DataTypes.STRING(100), primaryKey: true } },
    { sequelize, tableName: 'schema_migrations', underscored: true, updatedAt: false },
  )
  return SchemaMigration
}

/** Identificadores de las migraciones que todavía no se han aplicado a esta base. */
export async function pendingMigrations(sequelize: Sequelize): Promise<string[]> {
  const log = migrationLog(sequelize)
  await log.sync()
  const done = new Set((await log.findAll()).map((row) => row.id))
  return MIGRATIONS.filter((m) => !done.has(m.id)).map((m) => m.id)
}

/**
 * Pone la base al día: primero altera las tablas existentes (en orden y una sola vez) y después
 * crea las tablas que falten a partir de los modelos. Devuelve las migraciones aplicadas.
 */
export async function migrate(sequelize: Sequelize): Promise<string[]> {
  const pending = await pendingMigrations(sequelize)
  const q = sequelize.getQueryInterface()
  for (const migration of MIGRATIONS.filter((m) => pending.includes(m.id))) {
    await migration.up(q)
    await SchemaMigration.create({ id: migration.id })
  }
  await sequelize.sync()
  return pending
}
