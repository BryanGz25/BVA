import { ChangeDetectionStrategy, Component } from '@angular/core'
import { LazyScene } from '../three/lazy-scene'
import { Logo } from '../brand/logo'
import { HeroCopy } from './hero-copy'
import { ScrollVideoHero } from './scroll-video-hero'
import { VideoBackdrop } from '../ui/video-backdrop'
import { VIDEOS } from '../../config/videos'
import { HERO_VIDEO } from '../../config/site'
import { hero } from '../../content/es'
import type { SceneModule } from '../../lib/three/sceneModule'

/**
 * Portada. Con VITE_HERO_VIDEO_URL muestra el video controlado por scroll;
 * sin él, el logo en 3D (o el SVG mientras carga).
 */
@Component({
  selector: 'bva-hero',
  imports: [LazyScene, Logo, HeroCopy, ScrollVideoHero, VideoBackdrop],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (video.src) {
      <bva-scroll-video-hero [src]="video.src" [poster]="video.poster" [label]="text.videoLabel" sectionId="inicio" labelledby="hero-title">
        <div class="page-container relative z-1 grid grid-cols-12 items-center gap-x-grid gap-y-8">
          <bva-hero-copy />
        </div>
      </bva-scroll-video-hero>
    } @else {
      <section
        id="inicio"
        aria-labelledby="hero-title"
        class="relative flex min-h-svh items-center overflow-hidden bg-transparent pt-[calc(var(--spacing-header)+3rem)] pb-16 text-white max-[960px]:min-h-0 max-[520px]:pt-[calc(var(--spacing-header)+2rem)]"
      >
        <bva-video-backdrop [video]="videos.hero" veil="left" />
        <div class="page-container relative z-1 grid grid-cols-12 items-center gap-x-grid gap-y-8">
          <bva-hero-copy />
          <bva-lazy-scene
            [loader]="loadLogoScene"
            [label]="text.sceneLabel"
            className="relative col-[8/span_5] mr-[calc(var(--spacing-gutter)*-1.5)] h-[min(72vh,620px)] max-[960px]:col-span-full max-[960px]:m-0 max-[960px]:h-[clamp(220px,50vw,340px)]"
          >
            <div class="grid h-full place-items-center"><bva-logo [size]="260" tone="light" /></div>
          </bva-lazy-scene>
        </div>
      </section>
    }
  `,
})
export class Hero {
  protected readonly text = hero
  protected readonly video = HERO_VIDEO
  protected readonly videos = VIDEOS
  protected readonly loadLogoScene = () => import('../three/scenes/logo-scene') as Promise<SceneModule>
}
