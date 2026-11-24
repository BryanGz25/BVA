import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { easeInOutCubic, range } from '../../../lib/three/easing'
import { PHASES, type BuildBlockData } from '../../../lib/three/buildLayout'

const IDENTITY = new THREE.Quaternion()

/**
 * Un bloque de la página. En "Diseñamos" se ve solo su contorno en su lugar (plano);
 * en "Lo construimos" la pieza sólida vuela desde lejos, gira y encaja.
 */
export default function BuildBlock({
  block,
  progress,
}: {
  block: BuildBlockData
  progress: MutableRefObject<number>
}) {
  const mesh = useRef<THREE.Mesh>(null)
  const material = useRef<THREE.MeshStandardMaterial>(null)
  const outline = useRef<THREE.LineSegments>(null)
  const outlineMaterial = useRef<THREE.LineBasicMaterial>(null)

  const geometry = useMemo(() => new THREE.BoxGeometry(block.w, block.h, block.depth), [block])
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry])
  const from = useMemo(() => new THREE.Vector3(...block.from), [block])
  const to = useMemo(() => new THREE.Vector3(...block.to), [block])
  const fromRotation = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(...block.fromRotation)),
    [block],
  )

  useFrame((state) => {
    const body = mesh.current
    const fill = material.current
    const wireframe = outline.current
    const wireMaterial = outlineMaterial.current
    if (!body || !fill || !wireframe || !wireMaterial) return

    const p = progress.current
    const start = PHASES.buildStart + block.order * PHASES.buildGap
    const t = easeInOutCubic(range(p, start, start + PHASES.buildLength))

    body.visible = t > 0.001
    body.position.lerpVectors(from, to, t)
    body.quaternion.slerpQuaternions(fromRotation, IDENTITY, t)
    fill.opacity = Math.min(1, t * 1.4)

    if (block.cta) {
      const launch = range(p, ...PHASES.launch)
      const pulse = (Math.sin(state.clock.elapsedTime * 4) + 1) / 2
      fill.emissiveIntensity = launch * (0.4 + pulse * 0.8)
      body.scale.setScalar(1 + launch * pulse * 0.06)
    }

    const wire = range(p, ...PHASES.blueprintIn) * (1 - range(p, ...PHASES.blueprintOut))
    wireframe.visible = wire > 0.001
    wireMaterial.opacity = wire * 0.9
  })

  return (
    <>
      <mesh ref={mesh} geometry={geometry} visible={false}>
        <meshStandardMaterial
          ref={material}
          color={block.color}
          emissive={block.color}
          emissiveIntensity={0}
          roughness={0.35}
          metalness={0.1}
          transparent
          opacity={0}
        />
      </mesh>
      <lineSegments ref={outline} geometry={edges} position={block.to} visible={false}>
        <lineBasicMaterial ref={outlineMaterial} color="#7A95FF" transparent opacity={0} />
      </lineSegments>
    </>
  )
}
