import { db } from "../db";
import { waterMeters, meterReadings } from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";
import { log } from "../index";

/**
 * Generate unique Turkana meter serial number
 * Format: TUR-MTR-YYYY-SSSSSS
 */
export function generateTurkanaMeterSerial(): string {
  const year = new Date().getFullYear();
  const prefix = "TUR-MTR";
  
  // Generate unique 6-digit suffix
  const suffix = Math.floor(Math.random() * 900000 + 100000).toString().padStart(6, "0");
  
  return `${prefix}-${year}-${suffix}`;
}

/**
 * Generate unique serial number and ensure it doesn't exist
 */
export async function generateUniqueMeterSerial(): Promise<string> {
  let serial = generateTurkanaMeterSerial();
  let attempts = 0;
  const maxAttempts = 100;

  while (attempts < maxAttempts) {
    const existing = await db
      .select()
      .from(waterMeters)
      .where(eq(waterMeters.serialNumber, serial))
      .limit(1);

    if (existing.length === 0) {
      return serial;
    }

    serial = generateTurkanaMeterSerial();
    attempts++;
  }

  throw new Error("Failed to generate unique meter serial number after multiple attempts");
}

/**
 * Validate meter serial number format
 */
export function validateMeterSerialFormat(serial: string): boolean {
  const pattern = /^TUR-MTR-\d{4}-\d{6}$/;
  return pattern.test(serial);
}

/**
 * Meter Service
 */
export class MeterService {
  /**
   * Register a new meter
   */
  async registerMeter(data: {
    serialNumber?: string;
    meterNumber?: string;
    meterType: string;
    manufacturer?: string;
    model?: string;
    capacity?: number;
    initialReading?: number;
    customerId?: number;
    installationLocation?: string;
    installerId?: number;
    createdBy?: number;
  }): Promise<{
    id: number;
    serialNumber: string;
    meterNumber: string | null;
    message: string;
  }> {
    // Generate serial number if not provided
    let serial = data.serialNumber;
    
    if (!serial) {
      serial = await generateUniqueMeterSerial();
    } else {
      // Validate format
      if (!validateMeterSerialFormat(serial)) {
        throw new Error("Serial number must be in format: TUR-MTR-YYYY-SSSSSS");
      }

      // Check if serial already exists
      const existing = await db
        .select()
        .from(waterMeters)
        .where(eq(waterMeters.serialNumber, serial))
        .limit(1);

      if (existing.length > 0) {
        throw new Error(`Serial number ${serial} already registered`);
      }
    }

    // Create meter
    const [meter] = await db
      .insert(waterMeters)
      .values({
        serialNumber: serial,
        meterNumber: data.meterNumber || null,
        meterType: data.meterType,
        manufacturer: data.manufacturer || null,
        model: data.model || null,
        capacity: data.capacity || null,
        initialReading: data.initialReading || 0,
        currentReading: data.initialReading || 0,
        customerId: data.customerId || null,
        installationLocation: data.installationLocation || null,
        installerId: data.installerId || null,
        createdBy: data.createdBy || null,
        status: "active",
        isCommunicating: data.meterType === "smart" ? true : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    log(`[Meter Service] Registered meter: ${serial}`);

    return {
      id: meter.id,
      serialNumber: meter.serialNumber,
      meterNumber: meter.meterNumber,
      message: "Meter registered successfully",
    };
  }

  /**
   * Get meter by serial number
   */
  async getMeterBySerial(serialNumber: string) {
    const [meter] = await db
      .select()
      .from(waterMeters)
      .where(eq(waterMeters.serialNumber, serialNumber))
      .limit(1);

    return meter;
  }

  /**
   * Get meter by ID
   */
  async getMeterById(id: number) {
    const [meter] = await db
      .select()
      .from(waterMeters)
      .where(eq(waterMeters.id, id))
      .limit(1);

    return meter;
  }

  /**
   * Get all meters
   */
  async getAllMeters(filters?: {
    status?: string;
    meterType?: string;
    customerId?: number;
  }) {
    let query = db.select().from(waterMeters);

    if (filters) {
      const conditions = [];
      if (filters.status) {
        conditions.push(eq(waterMeters.status, filters.status));
      }
      if (filters.meterType) {
        conditions.push(eq(waterMeters.meterType, filters.meterType));
      }
      if (filters.customerId) {
        conditions.push(eq(waterMeters.customerId, filters.customerId));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
    }

    return await query.orderBy(desc(waterMeters.createdAt));
  }

  /**
   * Update meter
   */
  async updateMeter(id: number, updates: Partial<typeof waterMeters.$inferInsert>) {
    const [updated] = await db
      .update(waterMeters)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(waterMeters.id, id))
      .returning();

    return updated;
  }

  /**
   * Record meter reading
   */
  async recordReading(data: {
    meterId: number;
    readingValue: number;
    readingType?: string;
    readerId?: number;
    readerName?: string;
    readerPhone?: string;
    photoUrl?: string;
    gpsLatitude?: number;
    gpsLongitude?: number;
    locationAccuracy?: number;
    billingPeriod?: string;
  }) {
    // Get previous reading
    const [previousReading] = await db
      .select()
      .from(meterReadings)
      .where(eq(meterReadings.meterId, data.meterId))
      .orderBy(desc(meterReadings.readingDate))
      .limit(1);

    const previousValue = previousReading?.readingValue || 0;
    const consumption = data.readingValue - previousValue;

    // Calculate period days
    let consumptionPeriodDays = 30; // Default
    if (previousReading?.readingDate) {
      const daysDiff = Math.floor(
        (new Date().getTime() - new Date(previousReading.readingDate).getTime()) /
        (1000 * 60 * 60 * 24)
      );
      consumptionPeriodDays = daysDiff;
    }

    // Create reading record
    const [reading] = await db
      .insert(meterReadings)
      .values({
        meterId: data.meterId,
        readingValue: data.readingValue,
        readingType: data.readingType || "manual",
        readerId: data.readerId || null,
        readerName: data.readerName || null,
        readerPhone: data.readerPhone || null,
        photoUrl: data.photoUrl || null,
        gpsLatitude: data.gpsLatitude || null,
        gpsLongitude: data.gpsLongitude || null,
        locationAccuracy: data.locationAccuracy || null,
        previousReading: previousValue,
        consumption,
        consumptionPeriodDays,
        billingPeriod: data.billingPeriod || null,
        readingDate: new Date(),
        createdAt: new Date(),
      })
      .returning();

    // Update meter's current reading
    await db
      .update(waterMeters)
      .set({
        currentReading: data.readingValue,
        updatedAt: new Date(),
      })
      .where(eq(waterMeters.id, data.meterId));

    log(`[Meter Service] Recorded reading for meter ${data.meterId}: ${data.readingValue}`);

    return reading;
  }

  /**
   * Get meter readings
   */
  async getMeterReadings(meterId: number, limit: number = 50) {
    return await db
      .select()
      .from(meterReadings)
      .where(eq(meterReadings.meterId, meterId))
      .orderBy(desc(meterReadings.readingDate))
      .limit(limit);
  }

  /**
   * Verify reading
   */
  async verifyReading(readingId: number, verifiedBy: number) {
    const [updated] = await db
      .update(meterReadings)
      .set({
        isVerified: true,
        verifiedBy,
        verificationDate: new Date(),
      })
      .where(eq(meterReadings.id, readingId))
      .returning();

    return updated;
  }
}

export const meterService = new MeterService();

