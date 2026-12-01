import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import PlatformDemo from './demo/PlatformDemo'
import FeatureList from './FeatureList'
import { HOME_ANCHORS, PATHS } from '../../routing/paths'
import { platform } from '../../content/es'

type PlatformSectionProps = { headingAs?: 'h1' | 'h2' | 'h3' }

/** "Tu negocio en una sola pantalla": la plataforma funcionando de fondo, con el texto encima. */
export default function PlatformSection({ headingAs = 'h2' }: PlatformSectionProps) {
  return (
    <section
      id={HOME_ANCHORS.platform}
      className="relative isolate overflow-hidden bg-ink pt-32 pb-24 text-white"
      aria-labelledby="plataforma-title"
    >
      <PlatformDemo label={platform.sceneLabel} />
      {/* Velo: oscurece arriba y abajo para leer el texto, y deja ver la demo en el centro. */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,11,0.96)_0%,rgba(10,10,11,0.6)_24%,rgba(10,10,11,0.08)_46%,rgba(10,10,11,0.2)_64%,rgba(10,10,11,0.97)_88%),radial-gradient(ellipse_at_center,transparent_55%,rgba(10,10,11,0.7)_100%)]"
        aria-hidden="true"
      />

      <div className="page-container relative z-[1] grid grid-cols-12 items-end gap-x-grid gap-y-8">
        <SectionHeading
          as={headingAs}
          id="plataforma-title"
          eyebrow={platform.eyebrow}
          title={platform.title}
          className="col-[1/span_6] max-[860px]:col-[1/-1]"
          onDark
        />
        <div className="col-[8/span_5] flex flex-col items-start gap-6 max-[860px]:col-[1/-1]">
          <p className="text-[1.0625rem] text-muted-on-dark">{platform.lead}</p>
          <Button to={PATHS.contact} variant="secondary" onDark>
            {platform.cta}
          </Button>
        </div>
      </div>

      {/* Hueco por donde se ve la plataforma funcionando. */}
      <div className="relative z-[1] h-[clamp(320px,40vw,540px)]" />

      <div className="page-container relative z-[1] flex flex-col gap-8">
        <p className="self-start rounded-md border border-line-dark bg-[rgba(10,10,11,0.8)] px-4 py-3 text-[0.9rem] text-muted-on-dark">
          {platform.exampleNote}
        </p>
        <FeatureList features={platform.features} />
      </div>
    </section>
  )
}
