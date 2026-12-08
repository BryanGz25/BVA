import * as THREE from 'three'
import { createSmallPlayGeometry, seededRandom } from '../../../lib/three/playGeometry'
import type { Stage, StageOptions } from '../../../lib/three/stage'
import type { SceneInstance, SceneProps } from '../../../lib/three/sceneModule'

export const stageOptions: StageOptions = {
  dpr: [1, 1.5],
  camera: { position: [0, 0, 6], fov: 50 },
  antialias: true,
  alpha: true,
}

const COUNT_WHITE = 26
const COUNT_BLUE = 10

type Item = { position: [number, number, number]; rotation: [number, number, number]; speed: number; scale: number }

function createItems(count: number, seed: number): Item[] {
  const random = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    position: [(random() - 0.5) * 18, (random() - 0.5) * 9, -1 - random() * 7],
    rotation: [random() * Math.PI, random() * Math.PI, random() * Math.PI],
    speed: 0.15 + random() * 0.35,
    scale: 0.6 + random() * 0.9,
  }))
}

/** Un campo de triángulos de play: una sola malla instanciada. */
function createPlayField(count: number, seed: number, color: string, opacity: number) {
  const mesh = new THREE.InstancedMesh(
    createSmallPlayGeometry(),
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.35 }),
    count,
  )
  const items = createItems(count, seed)
  const dummy = new THREE.Object3D()
  const place = (time: number) => {
    items.forEach((item, index) => {
      const [x, y, z] = item.position
      dummy.position.set(x, y + Math.sin(time * item.speed + index) * 0.25, z)
      dummy.rotation.set(
        item.rotation[0] + time * item.speed * 0.6,
        item.rotation[1] + time * item.speed,
        item.rotation[2],
      )
      dummy.scale.setScalar(item.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  place(0)
  return { mesh, place }
}

/** Campo de triángulos de play flotando detrás del texto de contacto. */
export default function createPlayFieldScene(stage: Stage, initial: SceneProps): SceneInstance {
  let animate = initial.active
  const { scene } = stage
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const key = new THREE.DirectionalLight(0xffffff, 1.4)
  key.position.set(3, 4, 5)
  scene.add(key)

  const white = createPlayField(COUNT_WHITE, 7, '#F4F4F5', 0.16)
  const blue = createPlayField(COUNT_BLUE, 21, '#2F5BFF', 0.85)
  scene.add(white.mesh, blue.mesh)

  return {
    update: ({ time }) => {
      if (!animate) return
      white.place(time)
      blue.place(time)
    },
    setProps: (props) => {
      animate = props.active
      stage.invalidate()
    },
  }
}
