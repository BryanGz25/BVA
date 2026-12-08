// Variables públicas del sitio (VITE_*) y modo de ejecución. Se generan antes de compilar
// (build/genEnv.ts) a partir de .env y de las variables del proceso. Nunca poner secretos aquí.
import { GENERATED_ENV } from './env.generated'

export const ENV = GENERATED_ENV
