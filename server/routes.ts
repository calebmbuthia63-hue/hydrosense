import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { batchProcess } from "./replit_integrations/batch";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register Integrations
  await setupAuth(app);
  registerAuthRoutes(app);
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
      
      // Auto-severity classification using OpenAI
      let severity = input.severity || 3;
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-5.1",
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

  // === Zones ===
  app.get(api.zones.list.path, async (req, res) => {
    const zones = await storage.getZones();
    res.json(zones);
  });

  app.post(api.zones.create.path, async (req, res) => {
    const input = api.zones.create.input.parse(req.body);
    const zone = await storage.createZone(input);
    res.status(201).json(zone);
  });

  // Seed data if empty
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingZones = await storage.getZones();
  if (existingZones.length === 0) {
    console.log("Seeding database...");
    const zone = await storage.createZone({ name: "Central Business District", slaHours: 24, lat: -1.2921, lng: 36.8219 });
    await storage.createAsset({ type: "water_pipe", lat: -1.2921, lng: 36.8219, zoneId: zone.id, status: "active" });
    await storage.createTicket({
      ticketNumber: "WS-SEED-001",
      issueType: "leak",
      description: "Major pipe burst on Main St",
      severity: 5,
      lat: -1.2921,
      lng: 36.8219,
      status: "submitted",
      photos: []
    });
  }
}
