import { useState } from 'react'
export function useExtraRuns() {
  const [quantity, setQuantity] = useState(1)
  return {
    quantity,
    change: (value: string) =>
      setQuantity(Math.min(10, Math.max(1, Math.trunc(Number(value) || 1)))),
  }
}
