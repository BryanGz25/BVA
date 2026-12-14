/** Esquema de la demostración pública de agentes: solo se elige un caso, nunca texto libre. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { DEMO_SCENARIO_IDS } from '../services/demoScenarios.js'
import { oneOf } from '../utils/validate.js'

/** POST /public/agent-demo/run { scenario } */
export const demoRunSchema = {
  scenario: ((value) => oneOf(value, DEMO_SCENARIO_IDS, 'Caso')) satisfies FieldRule<string>,
}
