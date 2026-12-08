import { effect } from '@angular/core'
import { scrollFraction } from '../utils/scrollFraction'
import { IS_BROWSER } from '../utils/browser'

/** Suavizado por cuadro: 1 = salto directo; valores bajos = más inercia. */
const EASE = 0.18
/** Diferencia mínima (en segundos) para pedir otro salto al video. */
const MIN_STEP = 1 / 60

/**
 * Vincula el `currentTime` de un <video> al avance del scroll dentro de una sección.
 *
 * Rendimiento:
 * - El evento de scroll es pasivo y solo marca un objetivo; nada se mide dentro de él.
 * - Un único requestAnimationFrame mide, suaviza y mueve el video. Se detiene solo cuando
 *   el video alcanza el objetivo, así que con la página quieta no se gasta CPU.
 * - Solo se pide un salto nuevo cuando el anterior terminó (`video.seeking`), para no
 *   saturar el decodificador.
 *
 * Para que el avance se vea fluido, el video debe tener un fotograma clave en cada cuadro:
 *   ffmpeg -i in.mp4 -an -vf scale=1600:-2 -c:v libx264 -g 1 -crf 26 -movflags +faststart out.mp4
 *
 * @param section sección alta que define el recorrido
 * @param video video que se controla
 * @param enabled false con "reducir movimiento": el video queda quieto
 */
export function useScrollVideo(
  section: () => HTMLElement | null | undefined,
  video: () => HTMLVideoElement | null | undefined,
  enabled: () => boolean,
) {
  effect((onCleanup) => {
    const sectionEl = section()
    const videoEl = video()
    if (!IS_BROWSER || !enabled() || !sectionEl || !videoEl) return

    let frame = 0
    let current = 0

    const tick = () => {
      frame = 0
      const duration = videoEl.duration
      if (!Number.isFinite(duration) || duration <= 0) return

      const target = scrollFraction(sectionEl.getBoundingClientRect(), window.innerHeight)
      current += (target - current) * EASE
      if (Math.abs(target - current) < 0.001) current = target

      const time = current * duration
      if (!videoEl.seeking && Math.abs(videoEl.currentTime - time) > MIN_STEP) {
        videoEl.currentTime = time
      }
      if (current !== target || videoEl.seeking) frame = requestAnimationFrame(tick)
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }

    videoEl.pause()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    videoEl.addEventListener('loadedmetadata', schedule)
    schedule()

    onCleanup(() => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      videoEl.removeEventListener('loadedmetadata', schedule)
    })
  })
}
