import Button from '../ui/Button'
import { SITE } from '../../config/site'
import { booking } from '../../content/es'

type BookingButtonProps = { onDark?: boolean; className?: string }

/** «Agendar una llamada»: abre la agenda configurada. Sin VITE_BOOKING_URL no se muestra. */
export default function BookingButton({ onDark = false, className }: BookingButtonProps) {
  if (!SITE.bookingUrl) return null
  return (
    <Button href={SITE.bookingUrl} variant="secondary" onDark={onDark} className={className}>
      {booking.cta} ↗
    </Button>
  )
}
