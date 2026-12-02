import { requireActiveSubscription } from '../middlewares/requireActiveSubscription.js'
import { listStops, writeStops } from '../controllers/logisticsStopsController.js'
import { Router, type RequestHandler } from 'express'
import { createService, createStaff, listServices, listStaff, updateService, updateStaff } from '../controllers/agendaCatalogController.js'
import { cancelAppointment, createAppointment, listAppointments, updateAppointment } from '../controllers/appointmentController.js'
import { mySubscription } from '../controllers/billingController.js'
import { createCustomer, deactivateCustomer, getCustomer, listCustomers, lookupCustomers, updateCustomer } from '../controllers/crmCustomerController.js'
import { convertLead, convertRequest, createLead, deleteLead, leadFunnel, listLeads, updateLead } from '../controllers/crmLeadController.js'
import {
  listDispatchAssignees, deleteVehicle, deleteDriver, createDispatch, createDriver, createVehicle, listDispatches, listDrivers, listVehicles, updateDispatch, updateDriver, updateVehicle,
} from '../controllers/logisticsController.js'
import { createOrder, getOrder, listOrders, updateOrderStatus } from '../controllers/orderController.js'
import { createProduct, listProducts, lowStock, moveStock, productMovements, updateProduct } from '../controllers/productController.js'
import { cancelReceivable, createReceivable, listReceivables, registerPayment } from '../controllers/receivableController.js'
import { tenantStats } from '../controllers/statsController.js'
import { availability, createBooking, createProperty, listBookings, listProperties, occupancy, updateBooking, updateProperty } from '../controllers/tourismController.js'
import type { ModuleKey } from '../config/modules.js'
import { requireModule, requireRole } from '../middlewares/requireRole.js'
import { TenantModule } from '../models/platform.js'
import { HttpError } from '../utils/httpError.js'

/** Lectura: todos los roles de la empresa (al visor se le ocultan los datos personales). */
const read = requireRole('owner', 'admin', 'agent', 'viewer')
/** Operación diaria: crear y editar. */
const write = requireRole('owner', 'admin', 'agent')
/** Catálogos, anulaciones y borrados: solo dueño o administrador. */
const manage = requireRole('owner', 'admin')

/** Pasa si la empresa tiene habilitado al menos uno de los módulos. */
const requireAnyModule =
  (keys: ModuleKey[]): RequestHandler =>
  async (req, _res, next) => {
    if (req.user?.kind !== 'user' || !req.user.tenantId) return next(new HttpError(403, 'No tiene permiso para esta acción'))
    const enabled = await TenantModule.enabledKeys(req.user.tenantId)
    return keys.some((key) => enabled.includes(key)) ? next() : next(new HttpError(403, 'Este módulo no está habilitado para su empresa'))
  }

/**
 * Módulos operativos de la empresa. Se monta después de verifyToken: cada ruta declara su módulo
 * y su rol. Cobros y logística forman parte del módulo de comercio.
 */
export const crmRouter = Router()

const crm = requireModule('crm')
crmRouter.get('/crm/customers', crm, read, listCustomers)
crmRouter.post('/crm/customers', crm, write, requireActiveSubscription, createCustomer)
crmRouter.get('/crm/customers/:id', crm, read, getCustomer)
crmRouter.patch('/crm/customers/:id', crm, write, requireActiveSubscription, updateCustomer)
crmRouter.delete('/crm/customers/:id', crm, manage, requireActiveSubscription, deactivateCustomer)
crmRouter.get('/crm/leads', crm, read, listLeads)
crmRouter.get('/crm/leads/funnel', crm, read, leadFunnel)
crmRouter.post('/crm/leads', crm, write, requireActiveSubscription, createLead)
crmRouter.patch('/crm/leads/:id', crm, write, requireActiveSubscription, updateLead)
crmRouter.delete('/crm/leads/:id', crm, manage, requireActiveSubscription, deleteLead)
crmRouter.post('/crm/leads/:id/convert', crm, write, requireActiveSubscription, convertLead)
crmRouter.post('/crm/requests/:id/convert', crm, write, requireActiveSubscription, convertRequest)
crmRouter.get('/customers/lookup', requireAnyModule(['crm', 'appointments', 'tourism', 'commerce']), write, lookupCustomers)

const agenda = requireModule('appointments')
crmRouter.get('/agenda/appointments', agenda, read, listAppointments)
crmRouter.post('/agenda/appointments', agenda, write, requireActiveSubscription, createAppointment)
crmRouter.patch('/agenda/appointments/:id', agenda, write, requireActiveSubscription, updateAppointment)
crmRouter.post('/agenda/appointments/:id/cancel', agenda, manage, requireActiveSubscription, cancelAppointment)
crmRouter.get('/agenda/services', agenda, read, listServices)
crmRouter.post('/agenda/services', agenda, manage, requireActiveSubscription, createService)
crmRouter.patch('/agenda/services/:id', agenda, manage, requireActiveSubscription, updateService)
crmRouter.get('/agenda/staff', agenda, read, listStaff)
crmRouter.post('/agenda/staff', agenda, manage, requireActiveSubscription, createStaff)
crmRouter.patch('/agenda/staff/:id', agenda, manage, requireActiveSubscription, updateStaff)

const tourism = requireModule('tourism')
crmRouter.get('/tourism/properties', tourism, read, listProperties)
crmRouter.post('/tourism/properties', tourism, manage, requireActiveSubscription, createProperty)
crmRouter.patch('/tourism/properties/:id', tourism, manage, requireActiveSubscription, updateProperty)
crmRouter.get('/tourism/bookings', tourism, read, listBookings)
crmRouter.post('/tourism/bookings', tourism, write, requireActiveSubscription, createBooking)
crmRouter.patch('/tourism/bookings/:id', tourism, write, requireActiveSubscription, updateBooking)
crmRouter.get('/tourism/availability', tourism, read, availability)
crmRouter.get('/tourism/occupancy', tourism, read, occupancy)

const commerce = requireModule('commerce')
crmRouter.get('/commerce/products', commerce, read, listProducts)
crmRouter.post('/commerce/products', commerce, manage, requireActiveSubscription, createProduct)
crmRouter.patch('/commerce/products/:id', commerce, manage, requireActiveSubscription, updateProduct)
crmRouter.post('/commerce/products/:id/stock', commerce, write, requireActiveSubscription, moveStock)
crmRouter.get('/commerce/products/:id/movements', commerce, read, productMovements)
crmRouter.get('/commerce/low-stock', commerce, read, lowStock)
crmRouter.get('/commerce/orders', commerce, read, listOrders)
crmRouter.post('/commerce/orders', commerce, write, requireActiveSubscription, createOrder)
crmRouter.get('/commerce/orders/:id', commerce, read, getOrder)
crmRouter.patch('/commerce/orders/:id', commerce, write, requireActiveSubscription, updateOrderStatus)

crmRouter.get('/receivables', commerce, read, listReceivables)
crmRouter.post('/receivables', commerce, write, requireActiveSubscription, createReceivable)
crmRouter.post('/receivables/:id/payments', commerce, write, requireActiveSubscription, registerPayment)
crmRouter.post('/receivables/:id/cancel', commerce, manage, requireActiveSubscription, cancelReceivable)

crmRouter.get('/logistics/vehicles', commerce, read, listVehicles)
crmRouter.post('/logistics/vehicles', commerce, manage, requireActiveSubscription, createVehicle)
crmRouter.patch('/logistics/vehicles/:id', commerce, write, requireActiveSubscription, updateVehicle)
crmRouter.get('/logistics/drivers', commerce, read, listDrivers)
crmRouter.post('/logistics/drivers', commerce, manage, requireActiveSubscription, createDriver)
crmRouter.patch('/logistics/drivers/:id', commerce, write, requireActiveSubscription, updateDriver)
crmRouter.get('/logistics/dispatches', commerce, read, listDispatches)
crmRouter.post('/logistics/dispatches', commerce, write, requireActiveSubscription, createDispatch)
crmRouter.patch('/logistics/dispatches/:id', commerce, write, requireActiveSubscription, updateDispatch)

// Plan y cifras del inicio: no dependen de un módulo concreto.
crmRouter.get('/billing/subscription', requireRole('owner'), mySubscription)
crmRouter.get('/tenant/stats', read, tenantStats)

crmRouter.delete('/logistics/vehicles/:id', commerce, manage, requireActiveSubscription, deleteVehicle)
crmRouter.delete('/logistics/drivers/:id', commerce, manage, requireActiveSubscription, deleteDriver)
crmRouter.get('/logistics/dispatches/:id/stops', commerce, read, listStops)
crmRouter.post('/logistics/dispatches/:id/stops', commerce, write, requireActiveSubscription, writeStops)
crmRouter.patch('/logistics/dispatches/:id/stops/reorder', commerce, write, requireActiveSubscription, writeStops)
crmRouter.patch('/logistics/dispatches/:id/stops/:stopId', commerce, write, requireActiveSubscription, writeStops)

crmRouter.get('/logistics/assignees', commerce, manage, listDispatchAssignees)
