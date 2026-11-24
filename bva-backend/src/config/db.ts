import { Sequelize } from 'sequelize'
import { config } from './env.js'

/**
 * Conexión de Sequelize a MySQL. Todas las consultas pasan por el ORM: los valores nunca se
 * concatenan en texto, Sequelize los envía como parámetros (sin inyección SQL).
 */
export const sequelize = new Sequelize(config.db.database, config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  timezone: '+00:00', // fechas en UTC
  logging: false,
  pool: { max: 10, min: 0, idle: 60_000, acquire: 30_000 },
  define: { charset: 'utf8mb4', collate: 'utf8mb4_0900_ai_ci', underscored: true },
  dialectOptions: { supportBigNumbers: true, bigNumberStrings: true },
})

/** Comprueba la conexión al arrancar para fallar pronto si MySQL no responde. */
export async function pingDatabase(): Promise<void> {
  await sequelize.authenticate()
}

/**
 * Crea las tablas que falten a partir de los modelos (no modifica las existentes).
 * La base de datos vacía debe existir; el esquema lo define solo el código de `src/models/`.
 */
export async function syncDatabase(): Promise<void> {
  await sequelize.sync()
}
