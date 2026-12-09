import { useSyncExternalStore } from 'react'
import { onPricingChange, pricingVersion } from '../config/pricing'

/** Sube cada vez que llegan precios nuevos del servidor: sirve de `key` para volver a dibujar. */
export const usePricingVersion = () => useSyncExternalStore(onPricingChange, pricingVersion, pricingVersion)
