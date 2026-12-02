import express, { Router } from 'express'
import { invoiceWebhook } from '../controllers/invoiceWebhookController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import { makeLimiter, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'

export function createInvoiceWebhookRouter(secret: string, store?: RateLimitStoreFactory) {
  const router = Router()
  router.post('/api/webhooks/n8n/facturas', noStore,
    makeLimiter({ name: 'n8nInvoices', limit: 60, windowMs: 60_000 }, store),
    express.raw({ type: 'application/json', limit: '400kb' }), invoiceWebhook(secret))
  return router
}
