import type { Request, Response } from 'express'
import { validated } from '../middlewares/validateRequest.js'
import { liveAvailable, runDemoScenario } from '../services/demoRunner.js'
import { DEMO_SCENARIO_IDS } from '../services/demoScenarios.js'
import type { demoRunSchema } from '../validators/demo.js'

/** GET /api/public/agent-demo — ¿hay IA en vivo disponible ahora? La página decide con esto el modo inicial. */
export function demoStatus(_req: Request, res: Response): void {
  res.json({ live: liveAvailable(), scenarios: DEMO_SCENARIO_IDS })
}

/**
 * POST /api/public/agent-demo/run { scenario } — ejecuta el agente real con datos ficticios.
 * Si la IA no está disponible o falla responde con error y la página muestra el resultado de ejemplo.
 */
export async function runDemo(_req: Request, res: Response): Promise<void> {
  const { scenario } = validated<typeof demoRunSchema>(res)
  res.json({ run: await runDemoScenario(scenario) })
}
