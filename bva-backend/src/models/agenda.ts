import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { foreignKey, primaryKey, type Id } from './shared.js'

/**
 * Horario de atención en hora LOCAL de la empresa (tenant.timezone). Sin profesional es el de la
 * empresa; con profesional reemplaza al de la empresa para esa persona. Un día puede tener varias
 * franjas (por ejemplo, 08:00–12:00 y 13:00–17:00). Un día sin franjas está cerrado.
 */
export class BusinessHours extends Model<InferAttributes<BusinessHours>, InferCreationAttributes<BusinessHours>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare staffId: CreationOptional<Id | null>
  /** 0 = domingo … 6 = sábado. */
  declare weekday: number
  /** «HH:MM», hora local. */
  declare opensAt: string
  /** «HH:MM», hora local; puede ser «24:00» (hasta la medianoche). */
  declare closesAt: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/**
 * Día o días cerrados (feriados, vacaciones, inventario): de `fromDate` a `toDate`, ambos incluidos,
 * en fechas locales. Sin profesional cierra toda la empresa.
 */
export class BusinessClosure extends Model<InferAttributes<BusinessClosure>, InferCreationAttributes<BusinessClosure>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare staffId: CreationOptional<Id | null>
  /** AAAA-MM-DD */
  declare fromDate: string
  /** AAAA-MM-DD */
  declare toDate: string
  declare reason: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/**
 * Reglas de la agenda que decide la empresa (una fila por empresa; sin fila, los valores por defecto).
 * Todas las columnas son opcionales: null = el valor por defecto de `AGENDA_DEFAULTS`.
 */
export class AgendaSettings extends Model<InferAttributes<AgendaSettings>, InferCreationAttributes<AgendaSettings>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** La IA agenda «por aprobar»: la cita ocupa el hueco y una persona la aprueba o la rechaza. */
  declare bookingApproval: CreationOptional<boolean | null>
  /** Horas mínimas antes de la cita para que la IA reprograme o cancele sola. */
  declare changeCutoffHours: CreationOptional<number | null>
  /** Horas que una cita «por aprobar» guarda el hueco (vence antes si faltan 2 horas para la cita). */
  declare approvalHoldHours: CreationOptional<number | null>
  /** Citas futuras activas que puede tener un cliente que creó el bot. */
  declare maxBotAppointments: CreationOptional<number | null>
  declare updatedBy: CreationOptional<Id | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

export type AgendaRules = { bookingApproval: boolean; changeCutoffHours: number; approvalHoldHours: number; maxBotAppointments: number }
export const AGENDA_DEFAULTS: Readonly<AgendaRules> = Object.freeze({ bookingApproval: false, changeCutoffHours: 24, approvalHoldHours: 12, maxBotAppointments: 2 })

/** Reglas efectivas de la empresa. */
export async function agendaRules(tenantId: Id): Promise<AgendaRules> {
  const row = await AgendaSettings.findOne({ where: { tenantId } })
  return {
    bookingApproval: row?.bookingApproval ?? AGENDA_DEFAULTS.bookingApproval,
    changeCutoffHours: row?.changeCutoffHours ?? AGENDA_DEFAULTS.changeCutoffHours,
    approvalHoldHours: row?.approvalHoldHours ?? AGENDA_DEFAULTS.approvalHoldHours,
    maxBotAppointments: row?.maxBotAppointments ?? AGENDA_DEFAULTS.maxBotAppointments,
  }
}

export function initAgenda(sequelize: Sequelize): void {
  AgendaSettings.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      bookingApproval: { type: DataTypes.BOOLEAN, allowNull: true },
      changeCutoffHours: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
      approvalHoldHours: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
      maxBotAppointments: { type: DataTypes.TINYINT.UNSIGNED, allowNull: true },
      updatedBy: foreignKey(true),
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'agenda_settings', indexes: [{ unique: true, fields: ['tenant_id'], name: 'uq_agenda_settings_tenant' }] },
  )
  BusinessHours.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      staffId: foreignKey(true),
      weekday: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, validate: { min: 0, max: 6 } },
      opensAt: { type: DataTypes.STRING(5), allowNull: false },
      closesAt: { type: DataTypes.STRING(5), allowNull: false },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'business_hours', indexes: [{ fields: ['tenant_id', 'staff_id', 'weekday'], name: 'ix_hours_tenant_staff_day' }] },
  )
  BusinessClosure.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      staffId: foreignKey(true),
      fromDate: { type: DataTypes.DATEONLY, allowNull: false },
      toDate: { type: DataTypes.DATEONLY, allowNull: false },
      reason: { type: DataTypes.STRING(120), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'business_closures', indexes: [{ fields: ['tenant_id', 'to_date'], name: 'ix_closures_tenant_to' }] },
  )
}
