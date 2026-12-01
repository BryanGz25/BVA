import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useTargetBox, useTourCard, type GuidedTourApi } from '../../hooks/useGuidedTour'
import { placeTourCard } from '../../utils/tourPosition'
import { tour as text } from '../../content/es'

const PAD = 8

/**
 * Recorrido guiado: oscurece la pantalla, resalta el elemento del paso y muestra una tarjeta
 * con la explicación junto a él (en celular, abajo). Esc cierra; las flechas avanzan y retroceden.
 */
export default function GuidedTour({ api }: { api: GuidedTourApi }) {
  const { step, index, total, next, back, close } = api
  const box = useTargetBox(step?.target ?? null)
  const card = useTourCard(index)
  if (!step || index === null) return null

  const last = index === total - 1
  const place = placeTourCard(box, card.size, { width: window.innerWidth, height: window.innerHeight })
  const cardStyle: CSSProperties | undefined =
    place.kind === 'float' ? { top: place.top, left: place.left } : undefined
  const cardPosition =
    place.kind === 'sheet'
      ? 'right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4'
      : 'w-[360px] transition-[top,left] duration-[320ms] ease-brand'

  // En el body: así ningún contenedor del asistente lo deja debajo de otros elementos fijos.
  return createPortal(
    <div className="fixed inset-0 z-[90]">
      {/* Clic fuera de la tarjeta: cierra el recorrido. */}
      <div className="absolute inset-0" onClick={close} aria-hidden="true" />
      {/* Hueco iluminado: la sombra enorme oscurece todo lo demás (va en style porque el anillo
          de Tailwind también usa box-shadow y se pisarían). */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed rounded-lg outline-2 outline-offset-0 outline-blue transition-[top,left,width,height] duration-[320ms] ease-brand ${box ? '' : 'inset-0 bg-[rgba(10,10,11,0.62)] outline-0'}`}
        style={
          box
            ? {
                top: box.top - PAD,
                left: box.left - PAD,
                width: box.width + PAD * 2,
                height: box.height + PAD * 2,
                boxShadow: '0 0 0 200vmax rgba(10, 10, 11, 0.62)',
              }
            : undefined
        }
      />
      <div
        ref={card.ref}
        role="dialog"
        aria-modal="true"
        aria-label={text.label}
        aria-describedby="tour-text"
        tabIndex={-1}
        style={cardStyle}
        className={`fixed flex flex-col gap-3 rounded-lg bg-white p-5 text-ink shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] outline-none ${cardPosition}`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">
            {text.counter(index + 1, total)}
          </span>
          <button
            type="button"
            onClick={close}
            className="cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-muted hover:bg-mist"
          >
            {text.skip}
          </button>
        </div>
        <div key={index} className="flex flex-col gap-1.5 animate-[fade-in_240ms_ease-out_both]">
          <p className="font-display text-[1.15rem] font-bold">{step.title}</p>
          <p id="tour-text" className="text-[0.925rem] leading-snug text-muted">
            {step.text}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <ol className="m-0 flex list-none gap-1.5 p-0" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <li
                key={i}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-[240ms] ${i === index ? 'w-5 bg-blue' : 'w-1.5 bg-line'}`}
              />
            ))}
          </ol>
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={back}
                className="inline-flex min-h-10 cursor-pointer items-center rounded-md border border-line px-4 font-semibold hover:bg-mist"
              >
                {text.back}
              </button>
            )}
            <button
              type="button"
              onClick={next}
              className="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-blue px-4 font-semibold text-white hover:bg-blue-strong"
            >
              {last ? text.finish : text.next}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
