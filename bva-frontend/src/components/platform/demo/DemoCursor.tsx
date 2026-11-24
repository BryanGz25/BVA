type DemoCursorProps = {
  position: [number, number]
  click: boolean
  frameKey: number
}

/** Puntero que se desliza entre los elementos; al hacer clic deja una onda. */
export default function DemoCursor({ position, click, frameKey }: DemoCursorProps) {
  const [x, y] = position
  return (
    <span
      className="absolute z-[2] size-[22px] transition-[left,top] duration-[900ms] ease-brand [filter:drop-shadow(0_2px_4px_rgba(0,0,0,0.5))]"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {click && (
        <span
          key={frameKey}
          className="absolute -top-3.5 -left-3.5 size-9 animate-ripple rounded-full border-2 border-blue-soft"
        />
      )}
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path d="M5 3l14 8-6.2 1.6L10 19z" fill="#FFFFFF" stroke="#0A0A0B" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
