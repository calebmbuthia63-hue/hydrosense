import { pgTable, text, serial, integer, boolean, timestamp, jsonb, doublePrecision, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import Auth and Chat models
export * from "./models/auth";
export * from "./models/chat";

// === DOMAIN MODELS ===

export const schemes = pgTable("schemes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const zones = pgTable("zones", {
  id: serial("id").primaryKey(),
  schemeId: integer("scheme_id").references(() => schemes.id).notNull(),
  name: text("name").notNull(),
  slaHours: integer("sla_hours").default(72).notNull(),
  // Simple center point for MVP, or GeoJSON text
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const assets = pgTable("assets", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'water_pipe', 'sewer_main', 'treatment_plant'
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  status: text("status").default("active").notNull(), // active, maintenance, retired
  zoneId: integer("zone_id").references(() => zones.id),
});

export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  ticketNumber: text("ticket_number").notNull().unique(), // Format: WS-2024-XXXX
  citizenId: text("citizen_id"), // Reference to auth.users.id (which is uuid string)
  assetId: integer("asset_id").references(() => assets.id),
  issueType: text("issue_type").notNull(), // leak, burst, blockage, no_water
  description: text("description"),
  severity: integer("severity").default(3), // 1-5
  status: text("status").default("submitted").notNull(), // submitted, in_progress, resolved, closed
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  photos: text("photos").array(), // URLs
  slaDeadline: timestamp("sla_deadline"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  userId: text("user_id"), // Reference to auth.users.id
  details: jsonb("details"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Staff Management
export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  role: text("role").notNull(), // admin, supervisor, billing_officer, field_manager, customer_service
  isActive: boolean("is_active").default(true).notNull(),
  enable2FA: boolean("enable_2fa").default(false).notNull(),
  slotNumber: integer("slot_number"), // Position within role limit
  lastLogin: timestamp("last_login"),
  lastLoginIp: text("last_login_ip"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const accessLogs = pgTable("access_logs", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").references(() => staff.id),
  userRole: text("user_role").notNull(),
  action: text("action").notNull(), // login, logout, access_denied, etc.
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").defaultNow(),
  details: jsonb("details"),
});

// Water Meter Management
export const waterMeters = pgTable("water_meters", {
  id: serial("id").primaryKey(),
  // Turkana-specific meter serial number format: TUR-MTR-YYYY-SSSSSS
  serialNumber: text("serial_number").notNull().unique(),
  meterNumber: text("meter_number").unique(), // Customer-facing number
  
  // Meter details
  meterType: text("meter_type").notNull(), // 'mechanical', 'smart', 'prepaid'
  manufacturer: text("manufacturer"),
  model: text("model"),
  capacity: integer("capacity"), // m³/hour
  initialReading: integer("initial_reading").default(0),
  currentReading: integer("current_reading"),
  
  // Installation details
  customerId: integer("customer_id").references(() => customers.id), // Reference to customers table
  installationDate: timestamp("installation_date").defaultNow(),
  installerId: integer("installer_id").references(() => staff.id),
  installationLocation: text("installation_location"), // e.g., "Outside gate", "Inside compound"
  
  // Calibration and maintenance
  lastCalibrationDate: timestamp("last_calibration_date"),
  calibrationDueDate: timestamp("calibration_due_date"),
  maintenanceSchedule: text("maintenance_schedule"), // monthly, quarterly, bi-annual
  
  // Status tracking
  status: text("status").default("active").notNull(), // active, inactive, faulty, removed, stolen
  isCommunicating: boolean("is_communicating").default(true), // For smart meters
  batteryLevel: integer("battery_level"), // For smart meters (percentage)
  signalStrength: integer("signal_strength"), // For smart meters (dBm)
  
  // Ownership and history
  previousSerial: text("previous_serial"), // If meter was replaced
  replacementReason: text("replacement_reason"),
  
  // Audit trail
  createdBy: integer("created_by").references(() => staff.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const meterReadings = pgTable("meter_readings", {
  id: serial("id").primaryKey(),
  meterId: integer("meter_id").references(() => waterMeters.id).notNull(),
  
  // Reading details
  readingValue: integer("reading_value").notNull(),
  readingDate: timestamp("reading_date").defaultNow().notNull(),
  readingType: text("reading_type").default("manual").notNull(), // 'manual', 'automatic', 'estimated', 'customer'
  
  // Reader information
  readerId: integer("reader_id").references(() => staff.id),
  readerName: text("reader_name"),
  readerPhone: text("reader_phone"),
  
  // Verification
  isVerified: boolean("is_verified").default(false),
  verifiedBy: integer("verified_by").references(() => staff.id),
  verificationDate: timestamp("verification_date"),
  
  // Photos/evidence
  photoUrl: text("photo_url"),
  gpsLatitude: doublePrecision("gps_latitude"),
  gpsLongitude: doublePrecision("gps_longitude"),
  locationAccuracy: doublePrecision("location_accuracy"), // in meters
  
  // Consumption calculation
  previousReading: integer("previous_reading"),
  consumption: integer("consumption"), // Current - Previous
  consumptionPeriodDays: integer("consumption_period_days"),
  
  // Billing linkage
  billingPeriod: text("billing_period"), // YYYY-MM format
  isBilled: boolean("is_billed").default(false),
  billId: integer("bill_id"), // Reference to bills table if exists
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Comprehensive Customer Management
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  
  // Personal Information
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  nationalId: text("national_id").unique(),
  
  // Contact Information
  primaryPhone: text("primary_phone").notNull(),
  email: text("email"),
  physicalAddress: text("physical_address"),
  zoneId: integer("zone_id").references(() => zones.id), // Zone assignment
  
  // Customer Category
  customerType: text("customer_type").default("individual"), // 'individual', 'company', 'institution', 'government'
  customerCategory: text("customer_category").default("domestic"), // 'domestic', 'commercial', 'industrial', 'institutional', 'public', 'special'
  
  // Financial Information
  accountNumber: text("account_number").unique().notNull(), // TUR-ACC-YYYY-TYPE-XXXXXX
  discountRate: numeric("discount_rate", { precision: 5, scale: 2 }).default("0.00"), // Percentage discount
  
  // Status and Verification
  registrationDate: timestamp("registration_date").defaultNow(),
  verificationStatus: text("verification_status").default("pending"), // 'pending', 'verified', 'rejected'
  verificationDate: timestamp("verification_date"),
  verifiedBy: integer("verified_by").references(() => staff.id),
  
  // Additional location-specific fields
  languagePreference: text("language_preference").default("en"), // en, sw
  
  // Audit trail
  createdBy: integer("created_by").references(() => staff.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const customerAccounts = pgTable("customer_accounts", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  propertyId: integer("property_id"), // Reference to properties table if exists
  
  // Account details
  accountNumber: text("account_number").unique().notNull(),
  accountType: text("account_type").default("combined"), // water, sewerage, combined
  openingBalance: numeric("opening_balance", { precision: 10, scale: 2 }).default("0.00"),
  currentBalance: numeric("current_balance", { precision: 10, scale: 2 }).default("0.00"),
  creditLimit: numeric("credit_limit", { precision: 10, scale: 2 }).default("0.00"),
  
  // Payment preferences
  preferredPaymentMethod: text("preferred_payment_method"),
  autoPayEnabled: boolean("auto_pay_enabled").default(false),
  autoPayThreshold: numeric("auto_pay_threshold", { precision: 10, scale: 2 }),
  mpesaPaybill: text("mpesa_paybill"), // Customer-specific paybill if applicable
  
  // Account status
  status: text("status").default("active"),
  suspensionReason: text("suspension_reason"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === SCHEMAS ===

export const insertSchemeSchema = createInsertSchema(schemes).omit({ id: true, createdAt: true, updatedAt: true });
export const insertZoneSchema = createInsertSchema(zones).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAssetSchema = createInsertSchema(assets).omit({ id: true });
export const insertTicketSchema = createInsertSchema(tickets).omit({ 
  id: true, 
  ticketNumber: true, 
  createdAt: true, 
  updatedAt: true,
  slaDeadline: true,
  status: true 
});

// === TYPES ===

export type Scheme = typeof schemes.$inferSelect;
export type Zone = typeof zones.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type AccessLog = typeof accessLogs.$inferSelect;
export type WaterMeter = typeof waterMeters.$inferSelect;
export type MeterReading = typeof meterReadings.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type CustomerAccount = typeof customerAccounts.$inferSelect;

export type InsertTicket = z.infer<typeof insertTicketSchema>;
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type InsertScheme = z.infer<typeof insertSchemeSchema>;
export type InsertZone = z.infer<typeof insertZoneSchema>;

export type CreateTicketRequest = InsertTicket;
export type UpdateTicketRequest = Partial<InsertTicket> & { status?: string };
