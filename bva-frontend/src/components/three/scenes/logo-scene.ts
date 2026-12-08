import * as THREE from 'three'
import { LOGO_SCALE, LOWER_PLAY, UPPER_PLAY, createPlayGeometry } from '../../../lib/three/playGeometry'
import { roundedBox } from '../../../lib/three/roundedBox'
import { easeOutCubic } from '../../../lib/three/easing'
import type { Stage, StageOptions } from '../../../lib/three/stage'
import type { SceneInstance, SceneProps } from '../../../lib/three/sceneModule'

export const stageOptions: StageOptions = {
  dpr: [1, 2],
  camera: { position: [0, 0, 7.2], fov: 35 },
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
}

const DEPTH = 0.55
const PRESS_EVERY = 6 // segundos entre cada "play"

const brandMaterial = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.18 })

const playPrism = (points: [number, number][], color: string) =>
  new THREE.Mesh(createPlayGeometry(points, { depth: DEPTH }), brandMaterial(color))

/** Logo de BVA en 3D para la portada. */
export default function createLogoScene(stage: Stage, initial: SceneProps): SceneInstance {
  let reduced = initial.reduced
  const { scene } = stage

  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const key = new THREE.DirectionalLight(0xffffff, 2.4)
  key.position.set(3, 4, 5)
  const fill = new THREE.DirectionalLight('#7A95FF', 0.9)
  fill.position.set(-4, -2, 2)
  const rim = new THREE.PointLight('#2F5BFF', 6, 8)
  rim.position.set(0, 0, -3)
  scene.add(key, fill, rim)

  const model = new THREE.Group()
  model.rotation.set(-0.08, -0.35, 0)
  const spine = new THREE.Mesh(
    roundedBox(9 * LOGO_SCALE, 44 * LOGO_SCALE, DEPTH + 0.12, 0.07, 4),
    brandMaterial('#F4F4F5'),
  )
  spine.position.set(-13.5 * LOGO_SCALE, 0, 0)
  const lowerPlay = new THREE.Group()
  lowerPlay.add(playPrism(LOWER_PLAY, '#2F5BFF'))
  model.add(spine, playPrism(UPPER_PLAY, '#F4F4F5'), lowerPlay)
  scene.add(model)

  let startedAt: number | null = null

  return {
    update: ({ time, delta, pointer }) => {
      if (startedAt === null) startedAt = time
      const local = time - startedAt

      if (reduced) {
        model.rotation.set(-0.08, -0.35, 0)
        lowerPlay.position.x = 0
        return
      }

      // El logo sigue suavemente al puntero
      const targetY = -0.35 + pointer.x * 0.45 + Math.sin(time * 0.4) * 0.08
      const targetX = -0.08 - pointer.y * 0.25
      model.rotation.y = THREE.MathUtils.damp(model.rotation.y, targetY, 3, delta)
      model.rotation.x = THREE.MathUtils.damp(model.rotation.x, targetX, 3, delta)
      model.position.y = Math.sin(time * 0.8) * 0.06

      // El play azul entra al cargar y luego se "presiona" cada pocos segundos
      let offset = 0
      if (local < 1.1) {
        offset = (1 - easeOutCubic(local / 1.1)) * -1.4
      } else {
        const cycle = (local - 1.1) % PRESS_EVERY
        if (cycle < 0.4) offset = -Math.sin((cycle / 0.4) * Math.PI) * 0.16
      }
      lowerPlay.position.x = offset
    },
    setProps: (props) => {
      reduced = props.reduced
      stage.invalidate()
    },
  }
}
