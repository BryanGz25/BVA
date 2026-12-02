import { ACTIVITY_KEY, writeActivity } from './sessionStore'

export type ActivityChannel = {
  /** Cuenta a las demás pestañas que hubo actividad en esta. */
  publish: (time: number) => void
  close: () => void
}

/**
 * Comparte la última actividad entre pestañas con BroadcastChannel; si el navegador no lo tiene,
 * usa el evento `storage`. La marca también queda guardada para las pestañas que abran después.
 */
export function openActivityChannel(onRemote: (time: number) => void): ActivityChannel {
  const receive = (value: unknown) => {
    const time = Number(value)
    if (Number.isFinite(time) && time > 0) onRemote(time)
  }

  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(ACTIVITY_KEY)
    channel.onmessage = (event: MessageEvent) => receive(event.data)
    return {
      publish: (time) => {
        writeActivity(time)
        channel.postMessage(time)
      },
      close: () => channel.close(),
    }
  }

  const onStorage = (event: StorageEvent) => event.key === ACTIVITY_KEY && receive(event.newValue)
  window.addEventListener('storage', onStorage)
  return {
    publish: writeActivity,
    close: () => window.removeEventListener('storage', onStorage),
  }
}
