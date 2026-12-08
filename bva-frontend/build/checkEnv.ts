// Revisa que estén los datos reales (WhatsApp, URL, datos legales) antes de compilar.
// En un build de producción real (ver isStrictRelease) detiene el proceso; en los demás solo avisa.
//   node build/checkEnv.ts
import { GENERATED_ENV } from '../src/config/env.generated'
import { isStrictRelease, releaseProblems } from './envCheck'

const problems = releaseProblems(GENERATED_ENV.vars)
if (problems.length > 0 && !GENERATED_ENV.dev) {
  const list = problems.map((p) => `  - ${p}`).join('\n')
  if (isStrictRelease('production', GENERATED_ENV.vars, process.env)) {
    console.error(`[bva] Faltan datos reales para publicar en producción:\n${list}\nComplete el .env (ver .env.example).`)
    process.exit(1)
  }
  console.warn(`\n[bva] Aviso: faltan datos reales (este build no debe publicarse así):\n${list}\n`)
}
