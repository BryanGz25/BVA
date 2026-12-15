import type { Model, ModelStatic, Sequelize } from 'sequelize'
import { sequelize } from '../config/db.js'
import { Tenant, initTenant } from './Tenant.js'
import { User, initUser } from './User.js'
import { Subscription, initSubscription } from './Subscription.js'
import { Customer, Lead, initCrm } from './crm.js'
import { Service, Staff, Appointment, initServiceModule } from './serviceModule.js'
import { AgendaSettings, BusinessClosure, BusinessHours, initAgenda } from './agenda.js'
import { Property, Booking, initTourism } from './tourism.js'
import { Product, Order, OrderItem, InventoryLog, initCommerce } from './commerce.js'
import { SuperAdmin, initSuperAdmin } from './SuperAdmin.js'
import { Session, LoginAttempt, SecurityBlock, AuditLog, initSecurity } from './security.js'
import { TenantModule, Campaign, ClientRequest, RequestNote, RequestMessage, AiAgent, initPlatform } from './platform.js'
import { DeletionRequest, initGovernance } from './governance.js'
import { Agent, AgentLicense, AgentToken, AgentRun, initAgents } from './agents.js'
import { Vehicle, Driver, Dispatch, DispatchStop, initLogistics } from './logistics.js'
import { Receivable, initReceivables } from './receivables.js'
import { Consent, PasswordResetToken, initAccount } from './account.js'
import { LoginChallenge, OauthFlow, MfaRecoveryCode, initLoginChallenges, initOauthFlows, initMfaRecoveryCodes } from './authFlows.js'
import { RequestAssignment, TenantRequestNote, initTenantRequests } from './tenantRequests.js'
import { WahaChat, WahaMessage, WahaRule, WahaSession, initWaha } from './waha.js'
import { SubscriptionPayment, initBilling } from './billing.js'
import { LegalDocument, PlatformNote, ReceivedInvoice, initPlatformContent } from './platformContent.js'
import { SocialPost, initSocial } from './social.js'
import { StoredFile, initFiles } from './files.js'
import { AgentFollowUp, AgentRunAction, AgentSchedule, SupplierInvoice, initAgentWork } from './agentWork.js'
import { EmailBroadcast, PageVisit, initAnalytics } from './analytics.js'
import { PlatformSetting, SupportMessage, SupportTicket, initSupport } from './support.js'
import {
  AgentOrder, AgentPayment, AgentProduct, AgentQuota, AgentSubscription, AgentTrial, PaymentCustomer, PaymentEvent, initAgentCommerce,
} from './agentCommerce.js'

export { Tenant, User, Subscription, Customer, Lead, Service, Staff, Appointment }
export { Property, Booking, Product, Order, OrderItem, InventoryLog }
export { SuperAdmin, Session, LoginAttempt, SecurityBlock, AuditLog }
export { TenantModule, Campaign, ClientRequest, RequestNote, RequestMessage, AiAgent }
export { DeletionRequest }
export { Agent, AgentLicense, AgentToken, AgentRun }
export { Vehicle, Driver, Dispatch, DispatchStop, Receivable }
export { Consent, PasswordResetToken }
export { LoginChallenge, OauthFlow, MfaRecoveryCode }
export { RequestAssignment, TenantRequestNote }
export { WahaChat, WahaMessage, WahaRule, WahaSession }
export { SubscriptionPayment, PlatformNote, LegalDocument, ReceivedInvoice, SocialPost, StoredFile }
export { AgentOrder, AgentPayment, AgentProduct, AgentQuota, AgentSubscription, AgentTrial, PaymentCustomer, PaymentEvent }
export { EmailBroadcast, PageVisit }
export { PlatformSetting, SupportMessage, SupportTicket }
export { AgentFollowUp, AgentRunAction, AgentSchedule, SupplierInvoice }
export { AgendaSettings, BusinessClosure, BusinessHours }
export { ValidationError } from './User.js'

/**
 * Define todos los modelos sobre una conexión y sus relaciones.
 * Borrado: RESTRICT por defecto (no se borra lo que tiene historia; se desactiva).
 * Solo las líneas de un pedido se borran con su pedido (CASCADE).
 */
export function initModels(connection: Sequelize) {
  initTenant(connection)
  initUser(connection)
  initSubscription(connection)
  initCrm(connection)
  initServiceModule(connection)
  initAgenda(connection)
  initTourism(connection)
  initCommerce(connection)
  initSuperAdmin(connection)
  initSecurity(connection)
  initPlatform(connection)
  initGovernance(connection)
  initAgents(connection)
  initLogistics(connection)
  initReceivables(connection)
  initAccount(connection)
  initTenantRequests(connection)
  initWaha(connection)
  initBilling(connection)
  initPlatformContent(connection)
  initSocial(connection)
  initFiles(connection)
  initAgentCommerce(connection)
  initLoginChallenges(connection)
  initOauthFlows(connection)
  initMfaRecoveryCodes(connection)
  initAnalytics(connection)
  initSupport(connection)
  initAgentWork(connection)

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' } as const

  // Todo cuelga de un tenant.
  const ownedByTenant = <M extends Model>(model: ModelStatic<M>) => {
    Tenant.hasMany(model, { foreignKey: 'tenantId', ...restrict })
    model.belongsTo(Tenant, { foreignKey: 'tenantId', ...restrict })
  }
  ownedByTenant(User)
  ownedByTenant(Subscription)
  ownedByTenant(Customer)
  ownedByTenant(Lead)
  ownedByTenant(Service)
  ownedByTenant(Staff)
  ownedByTenant(Appointment)
  ownedByTenant(BusinessHours)
  ownedByTenant(BusinessClosure)
  ownedByTenant(AgendaSettings)
  ownedByTenant(Property)
  ownedByTenant(Booking)
  ownedByTenant(Product)
  ownedByTenant(Order)
  ownedByTenant(OrderItem)
  ownedByTenant(InventoryLog)
  PageVisit.belongsTo(Tenant, { foreignKey: 'tenantId', ...restrict })

  Lead.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Lead.belongsTo(User, { as: 'assignee', foreignKey: 'assignedTo', ...restrict })
  Staff.belongsTo(User, { foreignKey: 'userId', ...restrict })
  BusinessHours.belongsTo(Staff, { foreignKey: 'staffId', ...restrict })
  BusinessClosure.belongsTo(Staff, { foreignKey: 'staffId', ...restrict })

  Appointment.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Appointment.belongsTo(Service, { foreignKey: 'serviceId', ...restrict })
  Appointment.belongsTo(Staff, { foreignKey: 'staffId', ...restrict })
  Customer.hasMany(Appointment, { foreignKey: 'customerId', ...restrict })

  Booking.belongsTo(Property, { foreignKey: 'propertyId', ...restrict })
  Booking.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Property.hasMany(Booking, { foreignKey: 'propertyId', ...restrict })

  Order.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Customer.hasMany(Order, { foreignKey: 'customerId', ...restrict })
  Order.hasMany(OrderItem, { as: 'items', foreignKey: 'orderId', onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  OrderItem.belongsTo(Order, { foreignKey: 'orderId', onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  OrderItem.belongsTo(Product, { foreignKey: 'productId', ...restrict })

  InventoryLog.belongsTo(Product, { foreignKey: 'productId', ...restrict })
  InventoryLog.belongsTo(Order, { foreignKey: 'orderId', ...restrict })
  InventoryLog.belongsTo(User, { foreignKey: 'userId', ...restrict })
  Product.hasMany(InventoryLog, { foreignKey: 'productId', ...restrict })

  // Agentes de IA: el catálogo es global; licencias, tokens y bitácora son de cada tenant.
  ownedByTenant(AgentLicense)
  ownedByTenant(AgentToken)
  ownedByTenant(AgentRun)
  AgentLicense.belongsTo(Agent, { foreignKey: 'agentId', ...restrict })
  AgentRun.belongsTo(Agent, { as: 'agent', foreignKey: 'agentId', ...restrict })
  AgentRun.belongsTo(User, { foreignKey: 'userId', ...restrict })
  AgentRun.belongsTo(User, { as: 'approver', foreignKey: 'approvedBy', ...restrict })
  AgentRun.belongsTo(AgentToken, { foreignKey: 'tokenId', ...restrict })
  AgentToken.belongsTo(User, { as: 'creator', foreignKey: 'createdBy', ...restrict })

  // Venta de agentes: compras, suscripciones, pagos y cupos de cada tenant.
  ownedByTenant(AgentOrder)
  ownedByTenant(AgentSubscription)
  ownedByTenant(AgentPayment)
  ownedByTenant(AgentQuota)
  ownedByTenant(AgentTrial)
  ownedByTenant(PaymentCustomer)
  AgentOrder.belongsTo(User, { as: 'buyer', foreignKey: 'userId', ...restrict })
  AgentTrial.belongsTo(User, { foreignKey: 'userId', ...restrict })
  AgentSubscription.belongsTo(AgentOrder, { as: 'order', foreignKey: 'orderId', ...restrict })
  AgentPayment.belongsTo(AgentOrder, { as: 'order', foreignKey: 'orderId', ...restrict })
  AgentPayment.belongsTo(AgentSubscription, { as: 'subscription', foreignKey: 'subscriptionId', ...restrict })

  // Logística: camiones, conductores y despachos.
  ownedByTenant(Vehicle)
  ownedByTenant(Driver)
  ownedByTenant(DispatchStop)
  DispatchStop.belongsTo(Dispatch, { foreignKey: 'dispatchId', ...restrict })
  DispatchStop.belongsTo(Order, { foreignKey: 'orderId', ...restrict })
  Dispatch.belongsTo(User, { as: 'assignee', foreignKey: 'assignedTo', ...restrict })
  ownedByTenant(Dispatch)
  Driver.belongsTo(User, { foreignKey: 'userId', ...restrict })
  Dispatch.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Dispatch.belongsTo(Order, { foreignKey: 'orderId', ...restrict })
  Dispatch.belongsTo(Vehicle, { foreignKey: 'vehicleId', ...restrict })
  Dispatch.belongsTo(Driver, { foreignKey: 'driverId', ...restrict })

  // Cuentas por cobrar.
  ownedByTenant(Receivable)
  Receivable.belongsTo(Customer, { foreignKey: 'customerId', ...restrict })
  Receivable.belongsTo(Order, { foreignKey: 'orderId', ...restrict })

  // Plataforma: lo que el super administrador gestiona sobre las empresas.
  ownedByTenant(TenantModule)
  const optionalTenant = <M extends Model>(model: ModelStatic<M>) => {
    Tenant.hasMany(model, { foreignKey: 'tenantId', ...restrict })
    model.belongsTo(Tenant, { foreignKey: 'tenantId', ...restrict })
  }
  optionalTenant(Campaign)
  optionalTenant(ClientRequest)
  optionalTenant(AiAgent)
  ClientRequest.hasMany(RequestNote, { as: 'notes', foreignKey: 'requestId', ...restrict })
  RequestNote.belongsTo(ClientRequest, { foreignKey: 'requestId', ...restrict })
  RequestNote.belongsTo(SuperAdmin, { as: 'author', foreignKey: 'authorId', ...restrict })
  ClientRequest.hasMany(RequestMessage, { as: 'messages', foreignKey: 'requestId', ...restrict })
  RequestMessage.belongsTo(ClientRequest, { foreignKey: 'requestId', ...restrict })
  RequestMessage.belongsTo(SuperAdmin, { as: 'author', foreignKey: 'authorId', ...restrict })
  ClientRequest.belongsTo(SuperAdmin, { as: 'assignee', foreignKey: 'assignedTo', ...restrict })
  Campaign.belongsTo(SuperAdmin, { foreignKey: 'createdBy', ...restrict })
  AiAgent.belongsTo(SuperAdmin, { foreignKey: 'createdBy', ...restrict })

  // Gobernanza: solicitudes de baja de cuentas de empresa.
  ownedByTenant(DeletionRequest)
  DeletionRequest.belongsTo(User, { foreignKey: 'userId', ...restrict })

  // Cuenta: enlaces de restablecimiento y consentimientos versionados.
  ownedByTenant(PasswordResetToken)
  PasswordResetToken.belongsTo(User, { foreignKey: 'userId', ...restrict })
  optionalTenant(Consent)
  // Seguimiento de solicitudes desde el panel de la empresa (responsable y notas internas).
  ownedByTenant(RequestAssignment)
  ownedByTenant(TenantRequestNote)
  RequestAssignment.belongsTo(ClientRequest, { foreignKey: 'requestId', ...restrict })
  RequestAssignment.belongsTo(User, { as: 'assignee', foreignKey: 'userId', ...restrict })
  RequestAssignment.belongsTo(User, { as: 'assigner', foreignKey: 'assignedBy', ...restrict })
  TenantRequestNote.belongsTo(ClientRequest, { foreignKey: 'requestId', ...restrict })
  TenantRequestNote.belongsTo(User, { as: 'author', foreignKey: 'authorId', ...restrict })

  // Bandeja de WhatsApp.
  ownedByTenant(WahaMessage)
  ownedByTenant(WahaRule)
  ownedByTenant(WahaSession)
  ownedByTenant(WahaChat)
  WahaMessage.belongsTo(User, { as: 'author', foreignKey: 'sentBy', ...restrict })
  WahaMessage.belongsTo(User, { as: 'handler', foreignKey: 'handledBy', ...restrict })
  // Pagos de las suscripciones.
  ownedByTenant(SubscriptionPayment)
  SubscriptionPayment.belongsTo(Subscription, { foreignKey: 'subscriptionId', ...restrict })
  // Notas internas de BVA y documentos legales publicados.
  ownedByTenant(PlatformNote)
  PlatformNote.belongsTo(SuperAdmin, { as: 'author', foreignKey: 'authorId', ...restrict })
  LegalDocument.belongsTo(SuperAdmin, { as: 'publisher', foreignKey: 'publishedBy', ...restrict })
  ReceivedInvoice.belongsTo(SuperAdmin, { as: 'reviewer', foreignKey: 'reviewedBy', ...restrict })
  // Redes sociales y archivos de las empresas.
  ownedByTenant(SocialPost)
  SocialPost.belongsTo(User, { as: 'author', foreignKey: 'createdBy', ...restrict })
  SocialPost.belongsTo(User, { as: 'approver', foreignKey: 'approvedBy', ...restrict })
  ownedByTenant(StoredFile)
  StoredFile.belongsTo(User, { as: 'uploader', foreignKey: 'uploadedBy', ...restrict })
  // Lo que la empresa hizo con el resultado de un agente, y las facturas de proveedores que registró.
  ownedByTenant(AgentRunAction)
  AgentRunAction.belongsTo(AgentRun, { foreignKey: 'runId', ...restrict })
  AgentRunAction.belongsTo(User, { foreignKey: 'userId', ...restrict })
  ownedByTenant(SupplierInvoice)
  ownedByTenant(AgentSchedule)
  ownedByTenant(AgentFollowUp)
  // Si se borra la ejecución (limpieza del historial), el horario solo pierde la referencia.
  AgentSchedule.belongsTo(AgentRun, { as: 'lastRun', foreignKey: 'lastRunId', onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  AgentSchedule.belongsTo(User, { as: 'editor', foreignKey: 'updatedBy', onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  SupplierInvoice.belongsTo(AgentRun, { foreignKey: 'runId', ...restrict })
  SupplierInvoice.belongsTo(User, { as: 'creator', foreignKey: 'createdBy', ...restrict })
  SupplierInvoice.belongsTo(User, { as: 'reviewer', foreignKey: 'reviewedBy', ...restrict })
  // Soporte: tickets de las empresas a BVA con su hilo de mensajes.
  ownedByTenant(SupportTicket)
  SupportTicket.belongsTo(User, { as: 'requester', foreignKey: 'createdBy', ...restrict })
  SupportTicket.belongsTo(SuperAdmin, { as: 'assignee', foreignKey: 'assignedTo', ...restrict })
  SupportTicket.hasMany(SupportMessage, { as: 'messages', foreignKey: 'ticketId', ...restrict })
  SupportMessage.belongsTo(SupportTicket, { foreignKey: 'ticketId', ...restrict })
  PlatformSetting.belongsTo(SuperAdmin, { as: 'editor', foreignKey: 'updatedBy', ...restrict })

  return {
    Tenant, User, Subscription, Customer, Lead, Service, Staff, Appointment, Property, Booking, Product, Order, OrderItem, InventoryLog,
    SuperAdmin, Session, LoginAttempt, SecurityBlock, AuditLog, TenantModule, Campaign, ClientRequest, RequestNote, RequestMessage, AiAgent,
    DeletionRequest, Agent, AgentLicense, AgentToken, AgentRun, Vehicle, Driver, Dispatch, DispatchStop, Receivable,
    Consent, PasswordResetToken, LoginChallenge, OauthFlow, MfaRecoveryCode, RequestAssignment, TenantRequestNote,
    WahaRule, WahaMessage, WahaSession, WahaChat, SubscriptionPayment, PlatformNote, LegalDocument, ReceivedInvoice, SocialPost, StoredFile,
    AgentProduct, AgentOrder, AgentSubscription, AgentPayment, PaymentEvent, AgentQuota, AgentTrial, PaymentCustomer,
    PageVisit, EmailBroadcast, SupportTicket, SupportMessage, PlatformSetting, AgentRunAction, AgentSchedule, AgentFollowUp, SupplierInvoice, BusinessHours, BusinessClosure, AgendaSettings,
  }
}

/** Modelos conectados a MySQL con la configuración del entorno. */
export const models = initModels(sequelize)
