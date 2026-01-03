import type { Express } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { staffLimiter, StaffLimiter } from "../services/staff_limiter";
import { log } from "../index";

export function registerStaffRoutes(app: Express): void {
  // Get all staff members
  app.get("/api/staff", async (req, res) => {
    try {
      const staffMembers = await storage.getStaff();
      res.json(staffMembers);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get staff by ID
  app.get("/api/staff/:id", async (req, res) => {
    try {
      const staffMember = await storage.getStaffById(Number(req.params.id));
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get role limits
  app.get("/api/staff/role-limits", (req, res) => {
    try {
      const limits = StaffLimiter.getRoleLimits();
      res.json(limits);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Check if can add staff for a role
  app.get("/api/staff/check-role/:role", async (req, res) => {
    try {
      const { role } = req.params;
      const check = await staffLimiter.canAddStaff(role);
      res.json(check);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Create new staff member
  app.post("/api/staff", async (req, res) => {
    try {
      const schema = z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        email: z.string().email(),
        phone: z.string().min(10),
        role: z.enum(["admin", "supervisor", "billing_officer", "field_manager", "customer_service"]),
        enable2FA: z.boolean().default(false),
      });

      const input = schema.parse(req.body);

      // Enforce staff limits
      const enforcement = await staffLimiter.enforceStaffLimit(input.role, {
        enable2FA: input.enable2FA,
        phone: input.phone,
      });

      // Create staff member
      const staffMember = await storage.createStaff({
        ...input,
        slotNumber: enforcement.slot_number,
      });

      log(`[Staff] Created staff member: ${staffMember.firstName} ${staffMember.lastName} (${input.role})`);

      res.status(201).json({
        ...staffMember,
        requires_approval: enforcement.requires_approval,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: error.errors[0].message,
          field: error.errors[0].path.join("."),
        });
      }
      res.status(400).json({ message: error.message });
    }
  });

  // Update staff member
  app.put("/api/staff/:id", async (req, res) => {
    try {
      const schema = z.object({
        firstName: z.string().min(1).optional(),
        lastName: z.string().min(1).optional(),
        email: z.string().email().optional(),
        phone: z.string().min(10).optional(),
        role: z.enum(["admin", "supervisor", "billing_officer", "field_manager", "customer_service"]).optional(),
        enable2FA: z.boolean().optional(),
        isActive: z.boolean().optional(),
      });

      const input = schema.parse(req.body);
      const staffMember = await storage.updateStaff(Number(req.params.id), input);

      res.json(staffMember);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: error.errors[0].message,
          field: error.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // Get access logs
  app.get("/api/staff/access-logs", async (req, res) => {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const logs = await staffLimiter.getStaffAccessLogs(days);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get role capacity overview
  app.get("/api/staff/role-capacity", async (req, res) => {
    try {
      const limits = StaffLimiter.getRoleLimits();
      const capacity: Record<string, { current: number; max: number }> = {};

      for (const role of Object.keys(limits)) {
        const check = await staffLimiter.canAddStaff(role);
        capacity[role] = {
          current: check.current_count,
          max: check.limit,
        };
      }

      res.json(capacity);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });
}

