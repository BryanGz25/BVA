import { effect, signal, untracked } from '@angular/core'
import { crm } from '../content/es'
import { addStop, fetchStops, markStop, reorderStops, type RouteStop } from '../services/logisticsService'
import { HttpError } from '../services/httpClient'

export function useLogisticsRoute(id: () => string | number) {
  const stops = signal<RouteStop[]>([])
  const address = signal('')
  const orderId = signal('')
  const busy = signal(true)
  const error = signal('')
  let locked = false
  let generation = 0

  effect((onCleanup) => {
    const current = id()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    untracked(() => {
      generation++
      busy.set(true)
      error.set('')
      stops.set([])
    })
    fetchStops(current, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) stops.set(data.items)
      })
      .catch(() => {
        if (!controller.signal.aborted) error.set(crm.failed)
      })
      .finally(() => {
        if (!controller.signal.aborted) busy.set(false)
      })
  })

  async function save(action: () => Promise<void>) {
    if (locked) return
    locked = true
    const current = generation
    busy.set(true)
    error.set('')
    try {
      await action()
      const data = await fetchStops(id())
      if (current === generation) stops.set(data.items)
    } catch (e) {
      if (current === generation) error.set(e instanceof HttpError && e.detail ? e.detail : crm.failed)
    } finally {
      locked = false
      if (current === generation) busy.set(false)
    }
  }
  const add = () =>
    save(async () => {
      await addStop(id(), address(), orderId())
      address.set('')
      orderId.set('')
    })
  const mark = (stop: RouteStop, status: RouteStop['status']) => save(() => markStop(id(), stop.id, status))
  const move = (index: number, delta: number) => {
    const next = [...stops()]
    if (index + delta < 0 || index + delta >= next.length) return Promise.resolve()
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    return save(() => reorderStops(id(), next.map((stop) => stop.id)))
  }
  return { stops: stops.asReadonly(), address, orderId, busy: busy.asReadonly(), error: error.asReadonly(), add, move, mark }
}
