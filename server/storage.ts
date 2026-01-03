import { 
  type Ticket, type InsertTicket, type UpdateTicketRequest,
  type Asset, type InsertAsset,
  type Zone, type InsertZone,
  type Scheme, type InsertScheme,
  type AuditLog,
  type Staff, type AccessLog,
  type WaterMeter, type MeterReading,
  type Customer,
  tickets, assets, zones, schemes, auditLogs, staff, accessLogs, waterMeters, meterReadings, customers, waterMeters as waterMetersTable
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and } from "drizzle-orm";
import { authStorage, type IAuthStorage } from "./replit_integrations/auth";
import { chatStorage, type IChatStorage } from "./replit_integrations/chat";

export interface IStorage extends IAuthStorage, IChatStorage {
  // Tickets
  getTickets(): Promise<Ticket[]>;
  getTicket(id: number): Promise<Ticket | undefined>;
  createTicket(ticket: InsertTicket & { ticketNumber: string }): Promise<Ticket>;
  updateTicket(id: number, updates: UpdateTicketRequest): Promise<Ticket>;
  
  // Assets
  getAssets(): Promise<Asset[]>;
  createAsset(asset: InsertAsset): Promise<Asset>;
  
  // Schemes
  getSchemes(): Promise<Scheme[]>;
  getScheme(id: number): Promise<Scheme | undefined>;
  createScheme(scheme: InsertScheme): Promise<Scheme>;
  
  // Zones
  getZones(): Promise<Zone[]>;
  getZonesByScheme(schemeId: number): Promise<Zone[]>;
  getZone(id: number): Promise<Zone | undefined>;
  createZone(zone: InsertZone): Promise<Zone>;
  
  // Zone Customers
  getZoneCustomers(zoneId: number): Promise<any[]>;
  
  // Audit
  createAuditLog(log: { action: string, userId?: string, details: any }): Promise<AuditLog>;
  
  // Staff
  getStaff(): Promise<Staff[]>;
  getStaffById(id: number): Promise<Staff | undefined>;
  createStaff(staffData: { firstName: string; lastName: string; email: string; phone: string; role: string; enable2FA: boolean; slotNumber: number }): Promise<Staff>;
  updateStaff(id: number, updates: Partial<Staff>): Promise<Staff>;
  getAccessLogs(days?: number): Promise<AccessLog[]>;
}

export class DatabaseStorage implements IStorage {
  // Mixin auth and chat storage
  getUser = authStorage.getUser.bind(authStorage);
  upsertUser = authStorage.upsertUser.bind(authStorage);
  getConversation = chatStorage.getConversation.bind(chatStorage);
  getAllConversations = chatStorage.getAllConversations.bind(chatStorage);
  createConversation = chatStorage.createConversation.bind(chatStorage);
  deleteConversation = chatStorage.deleteConversation.bind(chatStorage);
  getMessagesByConversation = chatStorage.getMessagesByConversation.bind(chatStorage);
  createMessage = chatStorage.createMessage.bind(chatStorage);

  // Tickets
  async getTickets(): Promise<Ticket[]> {
    return await db.select().from(tickets).orderBy(desc(tickets.createdAt));
  }

  async getTicket(id: number): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    return ticket;
  }

  async createTicket(insertTicket: InsertTicket & { ticketNumber: string }): Promise<Ticket> {
    const [ticket] = await db.insert(tickets).values(insertTicket).returning();
    return ticket;
  }

  async updateTicket(id: number, updates: UpdateTicketRequest): Promise<Ticket> {
    const [ticket] = await db
      .update(tickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return ticket;
  }

  // Assets
  async getAssets(): Promise<Asset[]> {
    return await db.select().from(assets);
  }

  async createAsset(insertAsset: InsertAsset): Promise<Asset> {
    const [asset] = await db.insert(assets).values(insertAsset).returning();
    return asset;
  }

  // Schemes
  async getSchemes(): Promise<Scheme[]> {
    return await db.select().from(schemes).orderBy(schemes.name);
  }

  async getScheme(id: number): Promise<Scheme | undefined> {
    const [scheme] = await db.select().from(schemes).where(eq(schemes.id, id));
    return scheme;
  }

  async createScheme(insertScheme: InsertScheme): Promise<Scheme> {
    const [scheme] = await db.insert(schemes).values(insertScheme).returning();
    return scheme;
  }

  // Zones
  async getZones(): Promise<Zone[]> {
    return await db.select().from(zones).orderBy(zones.name);
  }

  async getZonesByScheme(schemeId: number): Promise<Zone[]> {
    return await db.select().from(zones).where(eq(zones.schemeId, schemeId)).orderBy(zones.name);
  }

  async getZone(id: number): Promise<Zone | undefined> {
    const [zone] = await db.select().from(zones).where(eq(zones.id, id));
    return zone;
  }

  async createZone(insertZone: InsertZone): Promise<Zone> {
    const [zone] = await db.insert(zones).values(insertZone).returning();
    return zone;
  }

  // Zone Customers - Simplified version that handles missing tables/columns
  async getZoneCustomers(zoneId: number): Promise<any[]> {
    try {
      console.log(`[getZoneCustomers] Fetching customers for zone ${zoneId} (type: ${typeof zoneId})`);
      
      // First, let's check what zone_ids actually exist in the database
      const { sql } = await import("drizzle-orm");
      const zoneCheck = await db.execute(sql`SELECT DISTINCT zone_id FROM customers WHERE zone_id IS NOT NULL LIMIT 10`);
      console.log(`[getZoneCustomers] Available zone_ids in database:`, zoneCheck.rows);
      
      // Check if customers table has zoneId column
      // First, try a simple query to see if zoneId column exists
      const zoneCustomers = await db
        .select({
          customerId: customers.id,
          nationalId: customers.nationalId,
          firstName: customers.firstName,
          lastName: customers.lastName,
          email: customers.email,
          primaryPhone: customers.primaryPhone,
          accountNumber: customers.accountNumber,
          zoneId: customers.zoneId, // Include zoneId to verify
        })
        .from(customers)
        .where(eq(customers.zoneId, zoneId));

      console.log(`[getZoneCustomers] Raw query returned ${zoneCustomers.length} rows for zone ${zoneId}`);
      if (zoneCustomers.length > 0) {
        console.log(`[getZoneCustomers] Sample customer:`, zoneCustomers[0]);
      }

      // Format the results
        return zoneCustomers.map((row, index) => {
          const accountNum = row.accountNumber || '';
          const accountDigits = accountNum.match(/\d+/g)?.join('') || '';
          const shortAccountNumber = accountDigits.length >= 5 
            ? accountDigits.slice(-5) 
            : accountDigits.padStart(5, '0');

          // Generate dummy meter reading between 18.5 and 20.5
          // Use index to create variation, but keep it consistent per customer
          const readingBase = 18.5;
          const readingRange = 2.0; // 20.5 - 18.5
          const readingVariation = (index % 10) / 10; // Cycle through 0.0 to 0.9
          const currentReading = readingBase + (readingVariation * readingRange);
          // Previous reading is 0.3 to 0.5 less than current
          const previousReading = Math.max(0, currentReading - (0.3 + (index % 3) * 0.1));

          return {
            nationalId: row.nationalId || 'N/A',
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email || `${row.firstName.toLowerCase()}.${row.lastName.toLowerCase()}@example.com`,
            phoneNumber: row.primaryPhone,
            meterSerialNumber: 'N/A',
            coordinates: 'N/A',
            accountNumber: shortAccountNumber,
            currentMeterReading: parseFloat(currentReading.toFixed(1)),
            previousMeterReading: parseFloat(previousReading.toFixed(1)),
            type: 'non-metered',
          };
        });
    } catch (error: any) {
      // Handle missing table or column errors gracefully
      const errorMessage = error.message || '';
      const errorCode = error.code || '';
      
      if (
        errorMessage.includes('water_meters') || 
        errorMessage.includes('zone_id') || 
        errorMessage.includes('customers') || 
        errorCode === '42703' || 
        errorCode === '42P01' ||
        errorCode === '42883'
      ) {
        console.error(`[getZoneCustomers] Table/column issue for zone ${zoneId}:`, errorMessage);
        console.error(`[getZoneCustomers] Error code: ${errorCode}`);
        console.error(`[getZoneCustomers] Full error:`, error);
        return [];
      }
      console.error('[getZoneCustomers] Unexpected error:', error);
      console.error('[getZoneCustomers] Error message:', errorMessage);
      console.error('[getZoneCustomers] Error code:', errorCode);
      throw error;
    }
  }

  // Audit
  async createAuditLog(log: { action: string, userId?: string, details: any }): Promise<AuditLog> {
    const [entry] = await db.insert(auditLogs).values(log).returning();
    return entry;
  }

  // Staff
  async getStaff(): Promise<Staff[]> {
    return await db.select().from(staff).orderBy(desc(staff.createdAt));
  }

  async getStaffById(id: number): Promise<Staff | undefined> {
    const [staffMember] = await db.select().from(staff).where(eq(staff.id, id));
    return staffMember;
  }

  async createStaff(staffData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: string;
    enable2FA: boolean;
    slotNumber: number;
  }): Promise<Staff> {
    const [newStaff] = await db.insert(staff).values({
      ...staffData,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return newStaff;
  }

  async updateStaff(id: number, updates: Partial<Staff>): Promise<Staff> {
    const [updated] = await db
      .update(staff)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(staff.id, id))
      .returning();
    return updated;
  }

  async getAccessLogs(days: number = 30): Promise<AccessLog[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    // Use SQL for date comparison
    return await db
      .select()
      .from(accessLogs)
      .where(sql`${accessLogs.timestamp} >= ${cutoffDate}`)
      .orderBy(desc(accessLogs.timestamp))
      .limit(100);
  }
}

export const storage = new DatabaseStorage();
