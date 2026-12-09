import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/sora/700.css'
import '@fontsource/sora/800.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import './styles/index.css'
import App from './app/App'
import { loadLivePricing } from './services/pricingService'

// Precios configurados en el panel de BVA (si la API no responde, quedan los del sitio).
void loadLivePricing()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
