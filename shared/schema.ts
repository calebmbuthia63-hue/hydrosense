import { pgTable, text, serial, integer, boolean, timestamp, jsonb, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import Auth and Chat models
export * from "./models/auth";
export * from "./models/chat";

// === DOMAIN MODELS ===

export const zones = pgTable("zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slaHours: integer("sla_hours").default(72).notNull(),
  // Simple center point for MVP, or GeoJSON text
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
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

// === SCHEMAS ===

export const insertZoneSchema = createInsertSchema(zones).omit({ id: true });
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

export type Zone = typeof zones.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

export type InsertTicket = z.infer<typeof insertTicketSchema>;
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type InsertZone = z.infer<typeof insertZoneSchema>;

export type CreateTicketRequest = InsertTicket;
export type UpdateTicketRequest = Partial<InsertTicket> & { status?: string };
