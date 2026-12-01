import PageHero from '../components/layout/PageHero'
import Button from '../components/ui/Button'
import TextInput from '../components/ui/TextInput'
import StatusMessage from '../components/ui/StatusMessage'
import JourneySteps from '../components/ui/JourneySteps'
import TrackingResult from '../components/tracking/TrackingResult'
import { usePageMeta } from '../hooks/usePageMeta'
import { useTracking } from '../hooks/useTracking'
import { SITE, hasWhatsapp, whatsappUrl } from '../config/site'
import { layout, pages, tracking as text } from '../content/es'

/** /seguimiento: la persona consulta en qué va su solicitud con su código y su correo. */
export default function TrackingPage() {
  usePageMeta({ title: pages.tracking.title, description: pages.tracking.description, noindex: true })
  const { values, status, message, result, handleChange, handleSubmit } = useTracking()
  const searching = status === 'searching'

  return (
    <>
      <PageHero compact eyebrow={text.eyebrow} title={pages.tracking.title} lead={text.lead} />
      <div className="bg-mist shadow-[0_0_0_100vmax_var(--color-mist)] [clip-path:inset(0_-100vmax)]">
        <div className="page-container grid grid-cols-[minmax(0,420px)_minmax(0,1fr)] items-start gap-8 pt-12 pb-32 max-[900px]:grid-cols-1">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 rounded-lg border border-line bg-white p-6">
            <TextInput
              id="seguimiento-code"
              name="code"
              label={text.code}
              placeholder={text.codePlaceholder}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={values.code}
              onChange={handleChange}
              required
            />
            <p className="-mt-3 text-[0.8rem] text-muted">{text.codeHelp}</p>
            <TextInput
              id="seguimiento-email"
              name="email"
              type="email"
              label={text.email}
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              required
            />
            <Button type="submit" disabled={searching} className="w-full">
              {searching ? text.searching : text.submit}
            </Button>
            <StatusMessage tone={status === 'error' || status === 'notFound' ? 'error' : 'neutral'}>{message}</StatusMessage>
            <p className="text-[0.85rem] text-muted">
              {hasWhatsapp ? text.help : text.helpEmail}{' '}
              {hasWhatsapp && (
                <>
                  <a href={whatsappUrl(text.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-strong">
                    {layout.whatsapp}
                  </a>{' '}
                  ·{' '}
                </>
              )}
              <a href={`mailto:${SITE.email}`} className="font-semibold text-blue-strong">{SITE.email}</a>
            </p>
          </form>

          {result ? (
            <TrackingResult request={result} />
          ) : (
            <div className="rounded-lg border border-line bg-white p-6">
              <JourneySteps />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
