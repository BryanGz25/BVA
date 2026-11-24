import { blankPreview } from '../../../content/es'
import type { Draft } from '../../../utils/blankPreview'

type PreviewItemsProps = { draft: Draft }

/** Productos o servicios del cliente en tarjetas con su precio. */
export default function PreviewItems({ draft }: PreviewItemsProps) {
  return (
    <div className="flex flex-col gap-6 bg-white px-5 py-12 @2xl:px-10 @2xl:py-16">
      <p className="font-(family-name:--pv-font) text-[1.6rem] leading-tight font-bold text-ink">{draft.itemsTitle || '—'}</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 @lg:grid-cols-2 @3xl:grid-cols-3">
        {draft.items.map((item, index) => (
          <li
            key={index}
            className="flex flex-col gap-3 rounded-md border border-line bg-white p-4 shadow-[0_8px_24px_-18px_rgba(10,10,11,0.35)] animate-[fade-in_300ms_ease-out_both]"
          >
            <span
              aria-hidden="true"
              className="block h-1.5 w-10 rounded-full bg-(--pv-accent) transition-colors duration-[520ms]"
            />
            <span className="font-semibold break-words text-ink">{item.name || '…'}</span>
            <div className="mt-auto flex items-center justify-between gap-3">
              <span className="text-[0.9rem] text-muted">{item.price}</span>
              <span className="rounded-full border border-(--pv-accent) px-3 py-1 text-[0.75rem] font-semibold text-ink">
                {blankPreview.site.order}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
