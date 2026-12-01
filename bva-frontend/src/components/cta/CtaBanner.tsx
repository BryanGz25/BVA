import Button from '../ui/Button'
import BookingButton from '../contact/BookingButton'
import VideoBackdrop from '../ui/VideoBackdrop'
import { VIDEOS } from '../../config/videos'
import { PATHS } from '../../routing/paths'
import { cta } from '../../content/es'

/** Banda de cierre con llamado a la acción, para las páginas internas. */
export default function CtaBanner() {
  return (
    <section
      className="relative overflow-hidden border-t border-line-dark bg-ink bg-[radial-gradient(ellipse_at_80%_50%,rgba(var(--accent-rgb),0.22),transparent_60%)] py-32 text-white"
      aria-labelledby="cta-title"
    >
      <VideoBackdrop video={VIDEOS.cta} veil="center" />
      <div className="page-container relative z-[1] flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 id="cta-title" className="text-[clamp(1.75rem,3.2vw,2.5rem)]">
            {cta.title}
          </h2>
          <p className="mt-2 max-w-[34rem] text-muted-on-dark">{cta.lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button to={PATHS.contact}>{cta.button}</Button>
          <BookingButton onDark />
        </div>
      </div>
    </section>
  )
}
