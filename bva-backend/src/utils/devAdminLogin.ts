/**
 * Solo para probar en la computadora de desarrollo: el super administrador entra con la contraseña,
 * sin la app autenticadora. Hacen falta las tres cosas: DEV_SKIP_ADMIN_MFA=true, que no sea producción
 * y que la base de datos sea local. En producción la variable hace fallar el arranque (config/env.ts).
 */
const LOCAL_DB_HOSTS = ['127.0.0.1', 'localhost', '::1']

export function skipsAdminMfa(env: { flag: string | undefined; isProduction: boolean; dbHost: string | undefined }): boolean {
  return env.flag === 'true' && !env.isProduction && LOCAL_DB_HOSTS.includes(env.dbHost ?? '127.0.0.1')
}
