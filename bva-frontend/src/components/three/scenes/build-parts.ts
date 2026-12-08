import * as THREE from 'three'
import { easeInOutCubic, easeOutBack, range } from '../../../lib/three/easing'
import { BLOCKS, FRAME, PHASES, type BuildBlockData } from '../../../lib/three/buildLayout'
import { getGlowTexture } from '../../../lib/three/glowTexture'
import { createSmallPlayGeometry, seededRandom } from '../../../lib/three/playGeometry'
import { roundedBox } from '../../../lib/three/roundedBox'

/** Cada pieza del modelo se actualiza en cada fotograma con el avance (0 a 3) y el tiempo. */
export type BuildPart = { object: THREE.Object3D; update: (progress: number, time: number) => void }

const IDENTITY = new THREE.Quaternion()

/** "Diseñamos la solución": cuadrícula de plano técnico detrás de la ventana. */
export function createBlueprintGrid(): BuildPart {
  const grid = new THREE.GridHelper(9, 24, '#2F5BFF', '#2F5BFF')
  const material = grid.material as THREE.Material
  material.transparent = true
  material.depthWrite = false
  material.opacity = 0.08
  grid.rotation.x = Math.PI / 2
  grid.position.z = -0.45
  return {
    object: grid,
    update: (p) => {
      const blueprint = range(p, ...PHASES.blueprintIn) * (1 - range(p, ...PHASES.blueprintOut))
      material.opacity = 0.06 + blueprint * 0.45
    },
  }
}

const BAR_Y = FRAME.height / 2 - FRAME.barHeight / 2
const BAR_Z = FRAME.depth / 2 + 0.01
const DOT_COLORS = ['#52525b', '#52525b', '#2F5BFF']

/** Ventana del navegador: empieza como un contorno fantasma y se vuelve sólida al diseñar. */
export function createBrowserFrame(): BuildPart {
  const group = new THREE.Group()
  const body = new THREE.MeshPhysicalMaterial({
    color: '#0d0d10',
    roughness: 0.25,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: 0.12,
  })
  group.add(new THREE.Mesh(roundedBox(FRAME.width, FRAME.height, FRAME.depth, 0.06, 3), body))

  const outline = new THREE.LineBasicMaterial({ color: '#7A95FF', transparent: true, opacity: 0.8 })
  group.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(FRAME.width, FRAME.height, FRAME.depth)), outline),
  )

  // Materiales de la barra superior: se crean una vez y solo cambia su opacidad.
  const basic = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 })
  const bar = basic('#18181b')
  const url = basic('#27272a')
  const dots = DOT_COLORS.map(basic)

  const barMesh = new THREE.Mesh(new THREE.PlaneGeometry(FRAME.width - 0.04, FRAME.barHeight), bar)
  barMesh.position.set(0, BAR_Y, BAR_Z)
  group.add(barMesh)
  dots.forEach((material, index) => {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), material)
    dot.position.set(-1.95 + index * 0.14, BAR_Y, BAR_Z + 0.005)
    group.add(dot)
  })
  const urlMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.12), url)
  urlMesh.position.set(0.2, BAR_Y, BAR_Z + 0.005)
  group.add(urlMesh)

  return {
    object: group,
    update: (p) => {
      const solid = range(p, ...PHASES.frameSolid)
      const launch = range(p, ...PHASES.launch)
      body.opacity = 0.12 + solid * 0.88
      outline.opacity = 0.25 + (1 - solid) * 0.55 + launch * 0.5
      bar.opacity = solid
      url.opacity = solid
      dots.forEach((material) => {
        material.opacity = solid
      })
    },
  }
}

/**
 * Un bloque de la página. En "Diseñamos" se ve solo su contorno en su lugar (plano);
 * en "Lo construimos" la pieza sólida vuela desde lejos, gira y encaja.
 */
function createBuildBlock(block: BuildBlockData): BuildPart {
  const group = new THREE.Group()
  const geometry = new THREE.BoxGeometry(block.w, block.h, block.depth)
  const material = new THREE.MeshStandardMaterial({
    color: block.color,
    emissive: block.color,
    emissiveIntensity: 0,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: 0,
  })
  const body = new THREE.Mesh(geometry, material)
  body.visible = false
  const wireMaterial = new THREE.LineBasicMaterial({ color: '#7A95FF', transparent: true, opacity: 0 })
  const wireframe = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), wireMaterial)
  wireframe.position.set(...block.to)
  wireframe.visible = false
  group.add(body, wireframe)

  const from = new THREE.Vector3(...block.from)
  const to = new THREE.Vector3(...block.to)
  const fromRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(...block.fromRotation))

  return {
    object: group,
    update: (p, time) => {
      const start = PHASES.buildStart + block.order * PHASES.buildGap
      const t = easeInOutCubic(range(p, start, start + PHASES.buildLength))
      body.visible = t > 0.001
      body.position.lerpVectors(from, to, t)
      body.quaternion.slerpQuaternions(fromRotation, IDENTITY, t)
      material.opacity = Math.min(1, t * 1.4)

      if (block.cta) {
        const launch = range(p, ...PHASES.launch)
        const pulse = (Math.sin(time * 4) + 1) / 2
        material.emissiveIntensity = launch * (0.4 + pulse * 0.8)
        body.scale.setScalar(1 + launch * pulse * 0.06)
      }

      const wire = range(p, ...PHASES.blueprintIn) * (1 - range(p, ...PHASES.blueprintOut))
      wireframe.visible = wire > 0.001
      wireMaterial.opacity = wire * 0.9
    },
  }
}

export const createBuildBlocks = (): BuildPart[] => BLOCKS.map(createBuildBlock)

const TYPING_DOTS = [-0.2, 0, 0.2]

/** "Conversamos": dos burbujas de chat frente a la ventana; una está escribiendo. */
export function createChatBubbles(): BuildPart {
  const root = new THREE.Group()
  const flat = (w: number, h: number, color: string, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), new THREE.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, 0.065)
    return mesh
  }

  const incoming = new THREE.Group()
  incoming.position.set(-1.15, 0.65, 1.3)
  incoming.rotation.set(0, 0.25, 0)
  incoming.add(
    new THREE.Mesh(
      roundedBox(1.6, 0.55, 0.12, 0.12, 4),
      new THREE.MeshPhysicalMaterial({ color: '#F4F4F5', roughness: 0.3, clearcoat: 1 }),
    ),
    flat(1.1, 0.07, '#a1a1aa', -0.15, 0.08),
    flat(0.7, 0.07, '#a1a1aa', -0.35, -0.08),
  )

  const outgoing = new THREE.Group()
  outgoing.position.set(1.05, -0.25, 1.6)
  outgoing.rotation.set(0, -0.25, 0)
  outgoing.add(
    new THREE.Mesh(
      roundedBox(1.1, 0.45, 0.12, 0.12, 4),
      new THREE.MeshPhysicalMaterial({ color: '#2F5BFF', roughness: 0.3, clearcoat: 1 }),
    ),
  )
  const dots = TYPING_DOTS.map((x) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
    dot.position.set(x, 0, 0.08)
    outgoing.add(dot)
    return dot
  })
  root.add(incoming, outgoing)

  return {
    object: root,
    update: (p, time) => {
      const show = 1 - range(p, ...PHASES.chatOut)
      root.visible = show > 0.001
      root.scale.setScalar(Math.max(0.0001, easeOutBack(show)))
      root.position.y = Math.sin(time * 1.2) * 0.06
      dots.forEach((dot, index) => {
        dot.position.y = Math.max(0, Math.sin(time * 6 - index * 0.7)) * 0.06
      })
    },
  }
}

const PARTICLES = 48
const TRAVEL = 4

/** Datos que salen de la página publicada: una sola malla instanciada (un solo dibujo en la GPU). */
function createDataParticles(): BuildPart {
  const random = seededRandom(9)
  const particles = Array.from({ length: PARTICLES }, () => ({
    direction: new THREE.Vector3(random() - 0.5, random() - 0.5, 0.4 + random()).normalize(),
    origin: new THREE.Vector3((random() - 0.5) * FRAME.width * 0.9, (random() - 0.5) * FRAME.height * 0.8, 0.1),
    speed: 0.25 + random() * 0.35,
    offset: random(),
  }))
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#7A95FF' }),
    PARTICLES,
  )
  mesh.visible = false
  const dummy = new THREE.Object3D()
  return {
    object: mesh,
    update: (p, time) => {
      const launch = range(p, ...PHASES.launch)
      mesh.visible = launch > 0.01
      if (!mesh.visible) return
      particles.forEach((particle, index) => {
        const travel = (time * particle.speed + particle.offset) % 1
        dummy.position.copy(particle.origin).addScaledVector(particle.direction, travel * TRAVEL)
        dummy.scale.setScalar(launch * (1 - travel) * 0.05 + 0.0001)
        dummy.updateMatrix()
        mesh.setMatrixAt(index, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}

/** Aviso flotante ("nuevo cliente", "cita confirmada") que aparece al lanzar. */
function createNotificationChip(position: [number, number, number], delay: number): BuildPart {
  const group = new THREE.Group()
  group.position.set(...position)
  group.rotation.set(0, -0.2, 0)
  group.visible = false
  group.add(
    new THREE.Mesh(
      roundedBox(1.05, 0.34, 0.08, 0.08, 4),
      new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.3, clearcoat: 1 }),
    ),
  )
  const play = new THREE.Mesh(createSmallPlayGeometry(0.16, 0.05), new THREE.MeshBasicMaterial({ color: '#2F5BFF' }))
  play.position.set(-0.36, 0, 0.06)
  const line = (w: number, h: number, color: string, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), new THREE.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, 0.045)
    return mesh
  }
  group.add(play, line(0.6, 0.06, '#18181b', 0.1, 0.05), line(0.44, 0.05, '#a1a1aa', 0.02, -0.07))
  const [launchStart] = PHASES.launch
  return {
    object: group,
    update: (p, time) => {
      const show = range(p, launchStart + delay, launchStart + delay + 0.5)
      group.visible = show > 0.001
      group.scale.setScalar(Math.max(0.0001, easeOutBack(show)))
      group.position.y = position[1] + Math.sin(time * 1.4 + delay * 10) * 0.06
    },
  }
}

/** "Lo ponemos en marcha": brillo detrás de la ventana, onda de lanzamiento, datos y avisos. */
export function createLaunchEffects(): BuildPart {
  const group = new THREE.Group()
  const glow = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const sprite = new THREE.Sprite(glow)
  sprite.position.set(0, 0, -0.6)
  sprite.scale.set(8, 6, 1)

  const ringFill = new THREE.MeshBasicMaterial({
    color: '#7A95FF',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.03, 96), ringFill)
  ring.position.set(0, 0, 0.2)
  ring.visible = false

  const parts = [createDataParticles(), createNotificationChip([2.35, 1.15, 0.9], 0), createNotificationChip([-2.45, -0.95, 1.1], 0.15)]
  group.add(sprite, ring, ...parts.map((part) => part.object))

  return {
    object: group,
    update: (p, time) => {
      const launch = range(p, ...PHASES.launch)
      glow.opacity = launch * 0.55
      const wave = (time * 0.45) % 1
      ring.visible = launch > 0.01
      ring.scale.setScalar(0.6 + wave * 2)
      ringFill.opacity = launch * (1 - wave) * 0.6
      parts.forEach((part) => part.update(p, time))
    },
  }
}
