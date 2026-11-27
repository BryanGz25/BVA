import { useRef, type ReactNode } from 'react'
import PreviewSite from '../clientSite/PreviewSite'
import BrowserWindow from '../ui/BrowserWindow'
import { usePreviewFocus } from '../../hooks/usePreviewFocus'
import { siteFromDraft } from '../../utils/siteModel'
import { blankPreview } from '../../content/es'
import {
  STEP_ZONE,
  siteAddress,
  type Device,
  type Draft,
  type PreviewZoneId,
  type PublishState,
  type StepId,
} from '../../utils/blankPreview'

type PreviewFrameProps = {
  draft: Draft
  logoUrl: string | null
  coverUrl: string | null
  stepId: StepId
  device: Device
  onDevice: (device: Device) => void
  publish: PublishState
  stage: number
  onEditZone: (zone: PreviewZoneId) => void
  /** Botón para ampliar o reducir la vista en celular. */
  sizeToggle?: ReactNode
}

const { frame, steps, publish: publishText } = blankPreview
const DEVICES: Device[] = ['desktop', 'mobile']

/**
 * Marco de navegador con la página de ejemplo. Cambia entre computadora y celular,
 * se desplaza solo hasta la zona del paso actual y muestra la publicación simulada.
 */
export default function PreviewFrame({
  draft,
  logoUrl,
  coverUrl,
  stepId,
  device,
  onDevice,
  publish,
  stage,
  onEditZone,
  sizeToggle,
}: PreviewFrameProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const zone = STEP_ZONE[stepId]
  usePreviewFocus(scrollRef, zone, { trigger: device })
  const label = steps.find((s) => s.id === stepId)?.short ?? ''
  const live = publish === 'done'
  const width = device === 'mobile' ? 'w-[min(390px,100%)]' : 'w-full'

  const overlay = (
    <>
      {publish === 'publishing' && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(255,255,255,0.86)] backdrop-blur-[2px] animate-[fade-in_200ms_ease-out_both]">
          <div className="flex flex-col items-center gap-4 px-6 text-center">
            <span
              aria-hidden="true"
              className="size-10 rounded-full border-[3px] border-line border-t-blue animate-spin-slow"
            />
            <span className="font-semibold text-ink">{publishText.stages[stage]}</span>
          </div>
        </div>
      )}
      {live && (
        <span className="pointer-events-none absolute top-14 right-4 z-30 rounded-full bg-success px-3 py-1 text-[0.75rem] font-bold text-white shadow-md animate-[rise_520ms_var(--ease-brand)_both]">
          ✓ {publishText.doneTitle}
        </span>
      )}
    </>
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div
        role="group"
        aria-label={frame.deviceGroup}
        className="flex justify-center gap-1 self-center rounded-full bg-white p-1 shadow-sm max-[1023px]:hidden"
      >
        {DEVICES.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={device === d}
            onClick={() => onDevice(d)}
            className={`min-h-9 cursor-pointer rounded-full px-4 text-[0.8rem] font-semibold transition-colors duration-[160ms] ${device === d ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
          >
            {frame.devices[d]}
          </button>
        ))}
      </div>

      <BrowserWindow
        url={siteAddress(draft.name, draft.plan)}
        live={live}
        label={frame.label(draft.name || '—')}
        scrollRef={scrollRef}
        overlay={overlay}
        actions={sizeToggle}
        className={`transition-[width] duration-[520ms] ease-brand max-[1023px]:w-full ${width}`}
      >
        <PreviewSite
          site={siteFromDraft(draft)}
          logoUrl={logoUrl}
          coverUrl={coverUrl}
          zone={zone}
          stepLabel={label}
          onEditZone={onEditZone}
        />
      </BrowserWindow>
    </div>
  )
}
