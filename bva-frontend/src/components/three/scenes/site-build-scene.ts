import * as THREE from 'three'
import { range } from '../../../lib/three/easing'
import type { Stage, StageOptions } from '../../../lib/three/stage'
import type { SceneInstance, SceneProps } from '../../../lib/three/sceneModule'
import {
  createBlueprintGrid,
  createBrowserFrame,
  createBuildBlocks,
  createChatBubbles,
  createLaunchEffects,
} from './build-parts'

export const stageOptions: StageOptions = {
  dpr: [1, 2],
  camera: { position: [0, 0.15, 10.5], fov: 35 },
  antialias: true,
  alpha: true,
}

/** Reflejos de estudio generados en la escena: no descargan ningún archivo (dos paneles de luz). */
function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene()
  const panel = (color: string, intensity: number, position: [number, number, number], scale: [number, number]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(scale[0], scale[1]), material)
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  panel('#ffffff', 2, [0, 4, 4], [8, 2])
  panel('#2F5BFF', 3, [-5, 0, 2], [2, 6])
  const generator = new THREE.PMREMGenerator(renderer)
  const target = generator.fromScene(studio, 0.04)
  generator.dispose()
  studio.traverse((object) => {
    const mesh = object as THREE.Mesh
    mesh.geometry?.dispose()
    ;(mesh.material as THREE.Material | undefined)?.dispose()
  })
  return target.texture
}

/** "Así lo ponemos en marcha": una página web que se arma paso a paso al hacer scroll. */
export default function createSiteBuildScene(stage: Stage, initial: SceneProps): SceneInstance {
  let props = initial
  const { scene } = stage

  scene.add(new THREE.AmbientLight(0xffffff, 0.45))
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(3, 4, 6)
  const fill = new THREE.DirectionalLight('#7A95FF', 0.8)
  fill.position.set(-5, -2, 3)
  const rim = new THREE.PointLight('#2F5BFF', 8, 9)
  rim.position.set(0, 0, -2.5)
  scene.add(key, fill, rim)
  scene.environment = createStudioEnvironment(stage.renderer)

  const parts = [
    createBlueprintGrid(),
    createBrowserFrame(),
    ...createBuildBlocks(),
    createChatBubbles(),
    createLaunchEffects(),
  ]
  // El modelo gira de un ángulo lateral (conversación) a casi de frente (lanzamiento) y sigue al puntero.
  const model = new THREE.Group()
  model.rotation.set(0.18, -0.62, 0)
  parts.forEach((part) => model.add(part.object))
  scene.add(model)

  // Avance continuo (0 a 3) que persigue suavemente al paso activo; con movimiento reducido salta directo.
  let progress = props.reduced ? (props.activeStep ?? 0) : 0

  return {
    update: ({ time: clock, delta, pointer }) => {
      const step = props.activeStep ?? 0
      progress = props.reduced ? step : THREE.MathUtils.damp(progress, step, 2.2, Math.min(delta, 0.1))
      const advance = range(progress, 0, 3)
      const time = props.active ? clock : 0
      const follow = props.reduced ? 0 : 1
      const targetY = THREE.MathUtils.lerp(-0.62, -0.2, advance) + follow * (pointer.x * 0.18 + Math.sin(time * 0.35) * 0.05)
      const targetX = THREE.MathUtils.lerp(0.18, 0.05, advance) - follow * pointer.y * 0.1
      model.rotation.y = THREE.MathUtils.damp(model.rotation.y, targetY, 3, delta)
      model.rotation.x = THREE.MathUtils.damp(model.rotation.x, targetX, 3, delta)
      model.position.y = Math.sin(time * 0.7) * 0.05 * follow
      parts.forEach((part) => part.update(progress, clock))
    },
    // Con el escenario en pausa, un cambio de paso pide un fotograma para reflejarlo.
    setProps: (next) => {
      props = next
      stage.invalidate()
    },
  }
}
