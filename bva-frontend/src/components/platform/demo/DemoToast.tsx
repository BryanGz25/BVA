import PlayMarker from '../../ui/PlayMarker'
import { platform } from '../../../content/es'

type DemoToastProps = { index: number | null; frameKey: number }

/** Notificación automática que entra por la derecha en su cuadro. */
export default function DemoToast({ index, frameKey }: DemoToastProps) {
  if (index === null) return null
  return (
    <span
      key={frameKey}
      className="absolute top-[4.2em] right-[1.4em] inline-flex animate-toast-in items-center gap-[0.6em] rounded-[0.7em] bg-white px-[1.1em] py-[0.8em] font-semibold text-ink [box-shadow:0_1.2em_2.4em_-1em_rgba(0,0,0,0.6)]"
    >
      <PlayMarker size="sm" />
      {platform.demo.toasts[index]}
    </span>
  )
}
