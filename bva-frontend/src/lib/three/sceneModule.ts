import type { SceneController, Stage, StageOptions } from './stage'

/** Props que toda escena recibe: si debe animarse y si la persona pidió movimiento reducido. */
export type SceneBaseProps = { active: boolean; reduced: boolean }

/** Props que una escena puede cambiar mientras está en pantalla (por ejemplo, el paso activo). */
export type SceneProps = SceneBaseProps & { activeStep?: number }

export type SceneInstance = SceneController & {
  /** Se llama cuando cambian las props (paso activo, movimiento reducido, etc.). */
  setProps?: (props: SceneProps) => void
}

/** Lo que cada archivo de escena exporta: sus opciones de escenario y la función que la arma. */
export type SceneModule = {
  stageOptions: StageOptions
  default: (stage: Stage, props: SceneProps) => SceneInstance
}
