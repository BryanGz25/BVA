import * as THREE from 'three'
import { WAVE_FRAGMENT, WAVE_VERTEX } from '../../../lib/three/waveShader'
import { getGlowTexture } from '../../../lib/three/glowTexture'
import { seededRandom } from '../../../lib/three/playGeometry'
import type { Stage, StageOptions } from '../../../lib/three/stage'
import type { SceneInstance, SceneProps } from '../../../lib/three/sceneModule'

/**
 * Fondo animado de todo el sitio: un paisaje de datos en ondas, trazos de luz que lo recorren
 * y halos azules. Canvas opaco (más barato de componer) y resolución limitada para cuidar la batería.
 */
export const stageOptions: StageOptions = {
  dpr: [1, 1.25],
  camera: { position: [0, 0, 12], fov: 50 },
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
  clearColor: '#0a0a0b',
}

const STREAKS = 18
const SPAN = 60

/** Avance del scroll de la página, de 0 (arriba) a 1 (abajo). */
const scrollProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return max > 0 ? window.scrollY / max : 0
}

/** Halos azules lejanos que dan profundidad al fondo. */
function addGlowLights(scene: THREE.Scene) {
  const lights = [
    { position: [-12, 6, -15] as [number, number, number], scale: 34, opacity: 0.32 },
    { position: [14, -4, -12] as [number, number, number], scale: 28, opacity: 0.22 },
  ]
  for (const light of lights) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getGlowTexture(),
        transparent: true,
        opacity: light.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    sprite.position.set(...light.position)
    sprite.scale.setScalar(light.scale)
    scene.add(sprite)
  }
}

/** Malla de ~24 000 puntos que ondula en la GPU. Al hacer scroll la "cámara" recorre el paisaje. */
function createWaveField() {
  const uniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uSize: { value: 3.4 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.25) },
    uOpacity: { value: 1 },
    uColorA: { value: new THREE.Color('#2a4bd8') },
    uColorB: { value: new THREE.Color('#a5b8ff') },
  }
  const points = new THREE.Points(
    new THREE.PlaneGeometry(60, 36, 200, 120),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: WAVE_VERTEX,
      fragmentShader: WAVE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  const group = new THREE.Group()
  group.position.set(0, -3, -2)
  group.rotation.set(0, 0, -0.15)
  group.add(points)
  return { group, uniforms }
}

/** Trazos de luz que viajan sobre el paisaje, como datos en movimiento. Una sola malla instanciada. */
function createDataStreaks() {
  const random = seededRandom(5)
  const streaks = Array.from({ length: STREAKS }, () => ({
    y: (random() - 0.5) * 30,
    z: 1 + random() * 1.5,
    speed: 0.02 + random() * 0.05,
    offset: random(),
    length: 1.2 + random() * 2.4,
  }))
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.03, 0.03),
    new THREE.MeshBasicMaterial({
      color: '#7A95FF',
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    STREAKS,
  )
  const dummy = new THREE.Object3D()
  const place = (time: number) => {
    streaks.forEach((streak, index) => {
      const travel = (time * streak.speed + streak.offset) % 1
      dummy.position.set(travel * SPAN - SPAN / 2, streak.y, streak.z)
      dummy.scale.set(streak.length, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, place }
}

export default function createBackgroundScene(stage: Stage, initial: SceneProps): SceneInstance {
  let reduced = initial.reduced
  addGlowLights(stage.scene)

  const landscape = new THREE.Group()
  landscape.rotation.set(-1.2, 0, 0)
  const wave = createWaveField()
  const streaks = createDataStreaks()
  landscape.add(wave.group, streaks.mesh)
  stage.scene.add(landscape)

  return {
    update: ({ time, delta }) => {
      const t = reduced ? 0 : time
      const scroll = scrollProgress()
      wave.uniforms.uTime.value = t
      wave.uniforms.uScroll.value = scroll
      wave.group.rotation.z = THREE.MathUtils.damp(wave.group.rotation.z, -0.15 + scroll * 0.5, 2, delta)
      wave.group.position.y = THREE.MathUtils.damp(wave.group.position.y, -3 + scroll * 4, 2, delta)
      streaks.place(t)
    },
    setProps: (props) => {
      reduced = props.reduced
      stage.invalidate()
    },
  }
}
