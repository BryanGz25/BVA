import * as THREE from 'three'

export type StageOptions = {
  /** Resolución mínima y máxima de píxeles por pixel CSS. */
  dpr: [number, number]
  camera: { position: [number, number, number]; fov: number }
  antialias: boolean
  alpha: boolean
  powerPreference?: WebGLPowerPreference
  /** Con color de fondo el lienzo es opaco (más barato de componer). */
  clearColor?: string
}

export type FrameState = {
  /** Segundos desde que se creó el escenario. */
  time: number
  /** Segundos desde el fotograma anterior (limitado). */
  delta: number
  /** Puntero normalizado de -1 a 1 respecto al lienzo (y hacia arriba). */
  pointer: { x: number; y: number }
}

export type SceneController = {
  /** Se llama en cada fotograma que se dibuja. */
  update?: (state: FrameState) => void
}

/**
 * Escenario Three.js mínimo: renderizador, escena, cámara, tamaño, puntero y bucle de dibujo.
 * Reemplaza al <Canvas> de React Three Fiber con los mismos valores por defecto (mapeo de tonos
 * ACES y espacio de color sRGB), para que las escenas se vean igual.
 * `setAlways(false)` equivale a frameloop="demand": solo dibuja al pedirlo con `invalidate()`.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly pointer = { x: 0, y: 0 }

  private readonly clock = new THREE.Clock()
  private readonly observer: ResizeObserver
  private readonly callbacks = new Set<(state: FrameState) => void>()
  private always = false
  private frame = 0
  private disposed = false

  constructor(
    private readonly container: HTMLElement,
    private readonly options: StageOptions,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: options.antialias,
      alpha: options.alpha,
      powerPreference: options.powerPreference ?? 'default',
    })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    if (options.clearColor) this.renderer.setClearColor(options.clearColor)
    else this.renderer.setClearColor(0x000000, 0)

    const canvas = this.renderer.domElement
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    container.appendChild(canvas)

    const [x, y, z] = options.camera.position
    this.camera = new THREE.PerspectiveCamera(options.camera.fov, 1, 0.1, 1000)
    this.camera.position.set(x, y, z)

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
    window.addEventListener('pointermove', this.onPointer, { passive: true })
    this.resize()
  }

  /** Suscribe una función que corre antes de cada dibujo. Devuelve cómo cancelarla. */
  onFrame(callback: (state: FrameState) => void) {
    this.callbacks.add(callback)
    return () => this.callbacks.delete(callback)
  }

  /** true = dibuja de continuo (animación); false = solo cuando se pide (equivale a frameloop="demand"). */
  setAlways(always: boolean) {
    if (this.disposed || always === this.always) return
    this.always = always
    if (always) {
      this.clock.getDelta() // descarta el tiempo que estuvo en pausa
      this.loop()
    } else {
      cancelAnimationFrame(this.frame)
      this.frame = 0
      this.invalidate()
    }
  }

  /** Pide un dibujo (útil cuando no está en modo continuo). */
  invalidate() {
    if (this.disposed || this.always || this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.render()
    })
  }

  /** Libera el renderizador y todo lo que la escena creó (geometrías, materiales y texturas). */
  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    window.removeEventListener('pointermove', this.onPointer)
    this.callbacks.clear()
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      mesh.geometry?.dispose()
      const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
      materials.forEach((material) => material.dispose())
    })
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private readonly onPointer = (event: PointerEvent) => {
    const rect = this.container.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    this.pointer.x = THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
    this.pointer.y = THREE.MathUtils.clamp(-((event.clientY - rect.top) / rect.height) * 2 + 1, -1, 1)
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.container
    if (!width || !height) return
    const [min, max] = this.options.dpr
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, min), max))
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.invalidate()
  }

  private loop = () => {
    if (this.disposed || !this.always) return
    this.frame = requestAnimationFrame(this.loop)
    this.render()
  }

  private render() {
    // Primero el delta: getElapsedTime() también avanza el reloj, y si va antes el delta queda en ~0
    // (las transiciones con damp nunca avanzaban: el modelo del proceso se quedaba en el paso 1).
    const delta = Math.min(this.clock.getDelta(), 0.1)
    const state: FrameState = { time: this.clock.elapsedTime, delta, pointer: this.pointer }
    this.callbacks.forEach((callback) => callback(state))
    this.renderer.render(this.scene, this.camera)
  }
}
