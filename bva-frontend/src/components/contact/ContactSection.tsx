import LazyScene from '../three/LazyScene'
import SectionHeading from '../ui/SectionHeading'
import VideoBackdrop from '../ui/VideoBackdrop'
import { VIDEOS } from '../../config/videos'
import ContactForm from './ContactForm'
import ContactDirect from './ContactDirect'
import { HOME_ANCHORS } from '../../routing/paths'
import { contact } from '../../content/es'

const loadPlayField = () => import('../three/scenes/PlayFieldScene')

type ContactSectionProps = { headingAs?: 'h1' | 'h2' | 'h3' }

/** Sección de contacto: texto y datos directos a la izquierda, formulario a la derecha. */
export default function ContactSection({ headingAs = 'h2' }: ContactSectionProps) {
  return (
    <section
      id={HOME_ANCHORS.contact}
      className="relative isolate overflow-hidden bg-[rgba(10,10,11,0.62)] py-32 text-white max-[960px]:py-24"
      aria-labelledby="contacto-title"
    >
      <VideoBackdrop
        video={VIDEOS.contact}
        veil="left"
        fallback={
          <LazyScene
            loader={loadPlayField}
            label={contact.sceneLabel}
            className="pointer-events-none absolute inset-0 z-[-1]"
          />
        }
      />

      <div className="page-container relative z-1 grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div className="col-[1/span_5] max-[960px]:col-span-full">
          <SectionHeading
            as={headingAs}
            id="contacto-title"
            eyebrow={contact.eyebrow}
            title={contact.title}
            lead={contact.lead}
            size="lg"
            onDark
          />
          <ContactDirect />
        </div>
        <div className="col-[7/span_6] max-[960px]:col-span-full">
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
