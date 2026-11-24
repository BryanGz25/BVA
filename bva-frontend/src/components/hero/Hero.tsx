import LazyScene from '../three/LazyScene'
import Logo from '../brand/Logo'
import HeroCopy from './HeroCopy'
import ScrollVideoHero from './ScrollVideoHero'
import VideoBackdrop from '../ui/VideoBackdrop'
import { VIDEOS } from '../../config/videos'
import { HERO_VIDEO } from '../../config/site'
import { hero } from '../../content/es'

const loadLogoScene = () => import('../three/scenes/LogoScene')
const sectionProps = { id: 'inicio', 'aria-labelledby': 'hero-title' }

/**
 * Portada. Con VITE_HERO_VIDEO_URL muestra el video controlado por scroll;
 * sin él, el logo en 3D (o el SVG mientras carga).
 */
export default function Hero() {
  if (HERO_VIDEO.src) {
    return (
      <ScrollVideoHero
        src={HERO_VIDEO.src}
        poster={HERO_VIDEO.poster}
        label={hero.videoLabel}
        {...sectionProps}
      >
        <div className="page-container relative z-[1] grid grid-cols-12 items-center gap-x-grid gap-y-8">
          <HeroCopy />
        </div>
      </ScrollVideoHero>
    )
  }

  return (
    <section
      className="relative flex min-h-svh items-center overflow-hidden bg-transparent pt-[calc(var(--spacing-header)+3rem)] pb-16 text-white max-[960px]:min-h-0 max-[520px]:pt-[calc(var(--spacing-header)+2rem)]"
      {...sectionProps}
    >
      <VideoBackdrop video={VIDEOS.hero} veil="left" />
      <div className="page-container relative z-[1] grid grid-cols-12 items-center gap-x-grid gap-y-8">
        <HeroCopy />
        <LazyScene
          loader={loadLogoScene}
          label={hero.sceneLabel}
          className="relative col-[8/span_5] mr-[calc(var(--spacing-gutter)*-1.5)] h-[min(72vh,620px)] max-[960px]:col-[1/-1] max-[960px]:m-0 max-[960px]:h-[clamp(220px,50vw,340px)]"
          fallback={
            <div className="grid h-full place-items-center">
              <Logo size={260} tone="light" />
            </div>
          }
        />
      </div>
    </section>
  )
}
