import type { Express } from "express";
import { createServer, type Server } from "http";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { handleLogin, handleLogout, getCurrentUser, isAuthenticated } from "./auth/simpleAuth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { batchProcess } from "./replit_integrations/batch";
import OpenAI from "openai";
import { TurkanaTimeService } from "./utils/time_utils";
import { registerStaffRoutes } from "./routes/staff";
import { registerMeterRoutes } from "./routes/meters";
import { registerCustomerRoutes } from "./routes/customers";
import { registerBulkSMSRoutes } from "./routes/bulk_sms";
import { registerZoneStatsRoutes } from "./routes/zone_stats";
import { registerUSSDRoutes } from "./routes/ussd";
import { registerUSSDEventsRoutes } from "./routes/ussd_events";

// Initialize OpenAI only if API key is provided (optional)
let openai: OpenAI | null = null;
if (process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
  try {
    openai = new OpenAI({
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    });
  } catch (error) {
    console.log("OpenAI not configured, AI features disabled");
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === Authentication Routes ===
  app.post("/api/login", handleLogin);
  app.post("/api/logout", handleLogout);
  app.get("/api/auth/user", getCurrentUser);
  
  // Register Integrations (only if configured)
  registerChatRoutes(app);
  registerImageRoutes(app);

  // === Tickets ===
  app.get(api.tickets.list.path, async (req, res) => {
    const tickets = await storage.getTickets();
    res.json(tickets);
  });

  app.get(api.tickets.get.path, async (req, res) => {
    const ticket = await storage.getTicket(Number(req.params.id));
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    res.json(ticket);
  });

  app.post(api.tickets.create.path, async (req, res) => {
    try {
      const input = api.tickets.create.input.parse(req.body);
      
      // Auto-generate ticket number
      const ticketNumber = `WS-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      
      // Auto-severity classification using OpenAI (if available)
      let severity = input.severity || 3;
      if (openai) {
        try {
          const response = await openai.chat.completions.create({
            model: "gpt-4o-mini", // Use a valid model name
            messages: [{
              role: "user", 
              content: `Classify the severity of this water/sewerage issue (1-5, 5 being critical) based on description: "${input.description}". Issue type: ${input.issueType}. Return JSON { "severity": number }`
            }],
            response_format: { type: "json_object" },
          });
          const result = JSON.parse(response.choices[0]?.message?.content || "{}");
          if (result.severity) severity = result.severity;
        } catch (e) {
          console.error("AI Severity classification failed:", e);
        }
      }

      const ticket = await storage.createTicket({ ...input, ticketNumber, severity });
      
      // Audit log
      const userId = (req.user as any)?.claims?.sub;
      await storage.createAuditLog({
        action: "TICKET_CREATED",
        userId,
        details: { ticketId: ticket.id, ticketNumber }
      });

      res.status(201).json(ticket);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.tickets.update.path, async (req, res) => {
    try {
      const input = api.tickets.update.input.parse(req.body);
      const ticket = await storage.updateTicket(Number(req.params.id), input);
      
      // Audit log
      const userId = (req.user as any)?.claims?.sub;
      await storage.createAuditLog({
        action: "TICKET_UPDATED",
        userId,
        details: { ticketId: ticket.id, updates: input }
      });

      res.json(ticket);
    } catch (err) {
      res.status(500).json({ message: "Update failed" });
    }
  });

  // === Assets ===
  app.get(api.assets.list.path, async (req, res) => {
    const assets = await storage.getAssets();
    res.json(assets);
  });

  app.post(api.assets.create.path, async (req, res) => {
    const input = api.assets.create.input.parse(req.body);
    const asset = await storage.createAsset(input);
    res.status(201).json(asset);
  });

  // === Schemes ===
  app.get("/api/schemes", async (req, res) => {
    try {
      console.log("[API] GET /api/schemes - Fetching schemes...");
      const schemes = await storage.getSchemes();
      console.log("[API] GET /api/schemes - Found", schemes.length, "schemes");
      res.setHeader('Content-Type', 'application/json');
      res.json(schemes);
    } catch (error: any) {
      console.error("[API] GET /api/schemes - Error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/schemes/:id", async (req, res) => {
    try {
      const scheme = await storage.getScheme(Number(req.params.id));
      if (!scheme) {
        return res.status(404).json({ message: "Scheme not found" });
      }
      res.json(scheme);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // === Zones ===
  app.get(api.zones.list.path, async (req, res) => {
    const zones = await storage.getZones();
    res.json(zones);
  });

  app.get("/api/zones/scheme/:schemeId", async (req, res) => {
    try {
      const zones = await storage.getZonesByScheme(Number(req.params.schemeId));
      res.json(zones);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/zones/:id", async (req, res) => {
    try {
      const zone = await storage.getZone(Number(req.params.id));
      if (!zone) {
        return res.status(404).json({ message: "Zone not found" });
      }
      res.json(zone);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Diagnostic endpoint to check customers
  app.get("/api/debug/customers", async (req, res) => {
    try {
      const { db } = await import("./db");
      const { customers } = await import("@shared/schema");
      const { sql } = await import("drizzle-orm");
      
      // Check total customers
      const totalResult = await db.execute(sql`SELECT COUNT(*) as count FROM customers`);
      const total = totalResult.rows[0]?.count || 0;
      
      // Check customers with zone_id
      const withZoneResult = await db.execute(sql`SELECT COUNT(*) as count FROM customers WHERE zone_id IS NOT NULL`);
      const withZone = withZoneResult.rows[0]?.count || 0;
      
      // Check customers without zone_id
      const withoutZoneResult = await db.execute(sql`SELECT COUNT(*) as count FROM customers WHERE zone_id IS NULL`);
      const withoutZone = withoutZoneResult.rows[0]?.count || 0;
      
      // Sample customers
      const sampleResult = await db.execute(sql`SELECT id, first_name, last_name, zone_id FROM customers LIMIT 5`);
      
      res.json({
        total: Number(total),
        withZone: Number(withZone),
        withoutZone: Number(withoutZone),
        sample: sampleResult.rows
      });
    } catch (error: any) {
      res.status(500).json({ 
        message: error.message,
        error: error.toString(),
        code: error.code 
      });
    }
  });

  app.get("/api/zones/:id/customers", async (req, res) => {
    try {
      const zoneId = Number(req.params.id);
      console.log(`[API] GET /api/zones/${zoneId}/customers`);
      const customers = await storage.getZoneCustomers(zoneId);
      console.log(`[API] Found ${customers.length} customers for zone ${zoneId}`);
      res.json(customers);
    } catch (error: any) {
      console.error(`[API] Error getting zone customers:`, error);
      res.status(500).json({ 
        message: error.message,
        error: error.toString(),
        code: error.code 
      });
    }
  });

  app.post(api.zones.create.path, async (req, res) => {
    const input = api.zones.create.input.parse(req.body);
    const zone = await storage.createZone(input);
    res.status(201).json(zone);
  });

  // === Time Service ===
  app.get("/api/time", (req, res) => {
    const now = TurkanaTimeService.getCurrentDateTime();
    const fiscalPeriod = TurkanaTimeService.getFiscalPeriod();
    
    res.json({
      timestamp: TurkanaTimeService.formatForAPI(now),
      datetime: {
        full: TurkanaTimeService.formatDateTime(now, 'full'),
        date: TurkanaTimeService.formatDateTime(now, 'date'),
        time: TurkanaTimeService.formatDateTime(now, 'time'),
        short: TurkanaTimeService.formatDateTime(now, 'short'),
      },
      timezone: TurkanaTimeService.getTimezone(),
      fiscalPeriod,
      iso: now.toISOString(),
    });
  });

  // === Staff Management ===
  registerStaffRoutes(app);

  // === Meter Management ===
  registerMeterRoutes(app);

  // === Customer Management ===
  registerCustomerRoutes(app);

  // === Bulk SMS ===
  registerBulkSMSRoutes(app);

  // === Zone Statistics ===
  registerZoneStatsRoutes(app);

  // === USSD Service ===
  registerUSSDRoutes(app);
  registerUSSDEventsRoutes(app);

  // Seed data if empty
  try {
    await seedDatabase();
  } catch (error: any) {
    console.error("Error seeding database:", error);
    // Don't fail server startup if seeding fails
  }

  // Manual seed endpoint for troubleshooting
  app.post("/api/seed", async (req, res) => {
    try {
      await seedDatabase();
      res.json({ message: "Database seeded successfully" });
    } catch (error: any) {
      console.error("Error seeding database:", error);
      res.status(500).json({ message: error.message, error: error.toString() });
    }
  });

  return httpServer;
}

async function seedDatabase() {
  try {
    const existingSchemes = await storage.getSchemes();
    if (existingSchemes.length === 0) {
      console.log("Seeding database with schemes and zones...");
      
      // Create schemes
      const katiluScheme = await storage.createScheme({ name: "Katilu Scheme" });
      console.log("Created Katilu Scheme:", katiluScheme.id);
      
      const lokoriScheme = await storage.createScheme({ name: "Lokori Scheme" });
      console.log("Created Lokori Scheme:", lokoriScheme.id);
      
      const kakumaScheme = await storage.createScheme({ name: "Kakuma Scheme" });
      console.log("Created Kakuma Scheme:", kakumaScheme.id);
      
      const lakeZoneScheme = await storage.createScheme({ name: "Lake Zone Scheme" });
      console.log("Created Lake Zone Scheme:", lakeZoneScheme.id);
      
      const lorugumScheme = await storage.createScheme({ name: "Lorugum Scheme" });
      console.log("Created Lorugum Scheme:", lorugumScheme.id);

      // Create zones for Katilu Scheme
      await storage.createZone({ schemeId: katiluScheme.id, name: "Katilu Center Zone", slaHours: 72 });
      await storage.createZone({ schemeId: katiluScheme.id, name: "Lopur Zone", slaHours: 72 });
      await storage.createZone({ schemeId: katiluScheme.id, name: "Korinyang Zone", slaHours: 72 });
      await storage.createZone({ schemeId: katiluScheme.id, name: "Lokapel Zone", slaHours: 72 });
      await storage.createZone({ schemeId: katiluScheme.id, name: "Kalemngorok Zone", slaHours: 72 });
      console.log("Created 5 zones for Katilu Scheme");

      // Create zones for Lokori Scheme
      await storage.createZone({ schemeId: lokoriScheme.id, name: "Lokori Center Zone", slaHours: 72 });
      console.log("Created 1 zone for Lokori Scheme");

      // Create zones for Kakuma Scheme
      await storage.createZone({ schemeId: kakumaScheme.id, name: "Gold Zone", slaHours: 72 });
      console.log("Created 1 zone for Kakuma Scheme");

      // Create zones for Lake Zone Scheme
      await storage.createZone({ schemeId: lakeZoneScheme.id, name: "Nachukui Zone", slaHours: 72 });
      await storage.createZone({ schemeId: lakeZoneScheme.id, name: "Lowoarengak Zone", slaHours: 72 });
      console.log("Created 2 zones for Lake Zone Scheme");

      // Create zones for Lorugum Scheme
      await storage.createZone({ schemeId: lorugumScheme.id, name: "Nadapal Zone", slaHours: 72 });
      console.log("Created 1 zone for Lorugum Scheme");

      console.log("✅ Schemes and zones seeded successfully");
    } else {
      console.log(`✅ Database already has ${existingSchemes.length} scheme(s)`);
    }
  } catch (error: any) {
    console.error("❌ Error in seedDatabase:", error);
    throw error;
  }
}
