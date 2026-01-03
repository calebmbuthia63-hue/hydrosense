import type { Express } from "express";
import { z } from "zod";
import { meterService, validateMeterSerialFormat } from "../services/meter_service";
import { log } from "../index";

export function registerMeterRoutes(app: Express): void {
  // Register new meter
  app.post("/api/meters/register", async (req, res) => {
    try {
      const schema = z.object({
        serialNumber: z.string().optional(),
        meterNumber: z.string().optional(),
        meterType: z.enum(["mechanical", "smart", "prepaid"]),
        manufacturer: z.string().optional(),
        model: z.string().optional(),
        capacity: z.number().optional(),
        initialReading: z.number().default(0),
        customerId: z.number().optional(),
        installationLocation: z.string().optional(),
        installerId: z.number().optional(),
        createdBy: z.number().optional(),
      });

      const input = schema.parse(req.body);

      // Validate serial number format if provided
      if (input.serialNumber && !validateMeterSerialFormat(input.serialNumber)) {
        return res.status(400).json({
          message: "Serial number must be in format: TUR-MTR-YYYY-SSSSSS",
        });
      }

      const result = await meterService.registerMeter(input);

      res.status(201).json(result);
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

  // Get all meters
  app.get("/api/meters", async (req, res) => {
    try {
      const filters = {
        status: req.query.status as string | undefined,
        meterType: req.query.meterType as string | undefined,
        customerId: req.query.customerId ? Number(req.query.customerId) : undefined,
      };

      const meters = await meterService.getAllMeters(filters);
      res.json(meters);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get meter by ID
  app.get("/api/meters/:id", async (req, res) => {
    try {
      const meter = await meterService.getMeterById(Number(req.params.id));
      if (!meter) {
        return res.status(404).json({ message: "Meter not found" });
      }
      res.json(meter);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get meter by serial number
  app.get("/api/meters/serial/:serialNumber", async (req, res) => {
    try {
      const meter = await meterService.getMeterBySerial(req.params.serialNumber);
      if (!meter) {
        return res.status(404).json({ message: "Meter not found" });
      }
      res.json(meter);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update meter
  app.put("/api/meters/:id", async (req, res) => {
    try {
      const schema = z.object({
        meterNumber: z.string().optional(),
        meterType: z.enum(["mechanical", "smart", "prepaid"]).optional(),
        manufacturer: z.string().optional(),
        model: z.string().optional(),
        capacity: z.number().optional(),
        status: z.enum(["active", "inactive", "faulty", "removed", "stolen"]).optional(),
        installationLocation: z.string().optional(),
        lastCalibrationDate: z.string().optional(),
        calibrationDueDate: z.string().optional(),
        maintenanceSchedule: z.string().optional(),
        isCommunicating: z.boolean().optional(),
        batteryLevel: z.number().optional(),
        signalStrength: z.number().optional(),
        previousSerial: z.string().optional(),
        replacementReason: z.string().optional(),
      });

      const input = schema.parse(req.body);
      const meter = await meterService.updateMeter(Number(req.params.id), input);

      res.json(meter);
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

  // Record meter reading
  app.post("/api/meters/:id/readings", async (req, res) => {
    try {
      const schema = z.object({
        readingValue: z.number().min(0),
        readingType: z.enum(["manual", "automatic", "estimated", "customer"]).default("manual"),
        readerId: z.number().optional(),
        readerName: z.string().optional(),
        readerPhone: z.string().optional(),
        photoUrl: z.string().url().optional(),
        gpsLatitude: z.number().optional(),
        gpsLongitude: z.number().optional(),
        locationAccuracy: z.number().optional(),
        billingPeriod: z.string().optional(), // YYYY-MM format
      });

      const input = schema.parse(req.body);
      const reading = await meterService.recordReading({
        meterId: Number(req.params.id),
        ...input,
      });

      res.status(201).json(reading);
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

  // Get meter readings
  app.get("/api/meters/:id/readings", async (req, res) => {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 50;
      const readings = await meterService.getMeterReadings(Number(req.params.id), limit);
      res.json(readings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Verify reading
  app.post("/api/meters/readings/:readingId/verify", async (req, res) => {
    try {
      const schema = z.object({
        verifiedBy: z.number(),
      });

      const input = schema.parse(req.body);
      const reading = await meterService.verifyReading(Number(req.params.readingId), input.verifiedBy);

      res.json(reading);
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

  // Generate meter serial number (for testing/preview)
  app.get("/api/meters/generate-serial", (req, res) => {
    try {
      const { generateTurkanaMeterSerial } = require("../services/meter_service");
      const serial = generateTurkanaMeterSerial();
      res.json({ serialNumber: serial, format: "TUR-MTR-YYYY-SSSSSS" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });
}

