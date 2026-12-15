import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize } from 'sequelize'
import { CURRENCY, foreignKey, money, primaryKey, type Id } from './shared.js'

/** Servicio que ofrece un negocio (consulta, corte, limpieza...). */
export class Service extends Model<InferAttributes<Service>, InferCreationAttributes<Service>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare name: string
  declare description: CreationOptional<string | null>
  declare durationMin: number
  declare price: string
  declare currency: CreationOptional<string>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Profesional que atiende. */
export class Staff extends Model<InferAttributes<Staff>, InferCreationAttributes<Staff>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  /** Opcional: si el profesional también entra al sistema. */
  declare userId: CreationOptional<Id | null>
  declare fullName: string
  declare specialty: CreationOptional<string | null>
  /** Salario mensual bruto en colones: lo usa RR. HH. para aguinaldo y vacaciones. Solo lo ven owner y admin. */
  declare monthlySalary: CreationOptional<string | null>
  /** AAAA-MM-DD */
  declare hiredOn: CreationOptional<string | null>
  declare email: CreationOptional<string | null>
  declare phone: CreationOptional<string | null>
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
}

/** Cita agendada. Fechas en UTC. */
export class Appointment extends Model<InferAttributes<Appointment>, InferCreationAttributes<Appointment>> {
  declare id: CreationOptional<Id>
  declare tenantId: Id
  declare customerId: Id
  declare serviceId: Id
  declare staffId: CreationOptional<Id | null>
  declare startsAt: Date
  declare endsAt: Date
  declare status: CreationOptional<'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'>
  /** Precio al momento de agendar. */
  declare price: string
  declare notes: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare assignedTo: CreationOptional<Id | null>
  /**
   * Cita «por aprobar» (la agendó la IA con el interruptor de aprobación encendido): ocupa el hueco
   * hasta este instante. Null = no espera aprobación.
   */
  declare approvalUntil: CreationOptional<Date | null>
  /** Quién la agendó cuando no fue una persona del panel: «whatsapp» (el bot). Null = el panel. */
  declare bookedVia: CreationOptional<string | null>
}

export function initServiceModule(sequelize: Sequelize): void {
  Service.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      name: { type: DataTypes.STRING(120), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      durationMin: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, validate: { min: 1 } },
      price: money(),
      currency: CURRENCY,
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'services', indexes: [{ unique: true, fields: ['tenant_id', 'name'] }] },
  )

  Staff.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      userId: foreignKey(true),
      fullName: { type: DataTypes.STRING(150), allowNull: false },
      specialty: { type: DataTypes.STRING(120), allowNull: true },
      monthlySalary: { type: DataTypes.DECIMAL(14, 2), allowNull: true },
      hiredOn: { type: DataTypes.DATEONLY, allowNull: true },
      email: { type: DataTypes.STRING(254), allowNull: true },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    { sequelize, underscored: true, tableName: 'staff', indexes: [{ unique: true, fields: ['tenant_id', 'user_id'] }] },
  )

  Appointment.init(
    {
      id: primaryKey,
      tenantId: foreignKey(),
      assignedTo: foreignKey(true),
      customerId: foreignKey(),
      serviceId: foreignKey(),
      staffId: foreignKey(true),
      startsAt: { type: DataTypes.DATE(3), allowNull: false },
      endsAt: { type: DataTypes.DATE(3), allowNull: false },
      status: {
        type: DataTypes.ENUM('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      price: money(),
      notes: { type: DataTypes.TEXT, allowNull: true },
      approvalUntil: { type: DataTypes.DATE(3), allowNull: true },
      bookedVia: { type: DataTypes.STRING(20), allowNull: true },
      createdAt: DataTypes.DATE(3),
      updatedAt: DataTypes.DATE(3),
    },
    {
      sequelize,
      underscored: true,
      tableName: 'appointments',
      indexes: [
        // Agenda del día o de la semana.
        { fields: ['tenant_id', 'starts_at'] },
        // Choques de horario por profesional.
        { fields: ['tenant_id', 'staff_id', 'starts_at'] },
        { fields: ['tenant_id', 'customer_id', 'starts_at'] },
        { fields: ['tenant_id', 'service_id'] },
      ],
      validate: {
        timeOrder(this: Appointment) {
          if (this.endsAt <= this.startsAt) throw new Error('La cita debe terminar después de empezar')
        },
      },
    },
  )
}
