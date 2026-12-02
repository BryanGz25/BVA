import { useEffect, useRef, useState } from 'react'
import { crm } from '../content/es'
import { addStop, fetchStops, markStop, reorderStops, type RouteStop } from '../services/logisticsService'
import { HttpError } from '../services/httpClient'

export function useLogisticsRoute(id: string | number) {
  const [stops, setStops] = useState<RouteStop[]>([])
  const [address, setAddress] = useState('')
  const [orderId, setOrderId] = useState('')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const locked = useRef(false)
  const generation = useRef(0)
  useEffect(() => {
    const controller = new AbortController()
    generation.current++
    setBusy(true)
    setError('')
    setStops([])
    fetchStops(id, controller.signal).then((data) => { if (!controller.signal.aborted) setStops(data.items) })
      .catch(() => { if (!controller.signal.aborted) setError(crm.failed) })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [id])
  async function save(action: () => Promise<void>) {
    if (locked.current) return
    locked.current = true
    const current = generation.current
    setBusy(true)
    setError('')
    try {
      await action()
      const data = await fetchStops(id)
      if (current === generation.current) setStops(data.items)
    } catch (e) {
      if (current === generation.current) setError(e instanceof HttpError && e.detail ? e.detail : crm.failed)
    } finally {
      locked.current = false
      if (current === generation.current) setBusy(false)
    }
  }
  const add = () => save(async () => { await addStop(id, address, orderId); setAddress(''); setOrderId('') })
  const mark = (stop: RouteStop, status: RouteStop['status']) => save(() => markStop(id, stop.id, status))
  const move = (index: number, delta: number) => {
    const next = [...stops]
    if (index + delta < 0 || index + delta >= next.length) return Promise.resolve()
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    return save(() => reorderStops(id, next.map((stop) => stop.id)))
  }
  return { stops, address, setAddress, orderId, setOrderId, busy, error, add, move, mark }
}
