import type { Express, Request, Response } from "express";
import { z } from "zod";
import { db } from "../db";
import { customers } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";

// SMS sending service (mock for now - integrate with Africa's Talking or similar)
async function sendSMS(phoneNumber: string, message: string): Promise<{ success: boolean; messageId?: string }> {
  // TODO: Integrate with Africa's Talking SMS API
  // For now, simulate SMS sending
  console.log(`[SMS] Sending to ${phoneNumber}: ${message.substring(0, 50)}...`);
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Simulate 95% success rate
  const success = Math.random() > 0.05;
  
  return {
    success,
    messageId: success ? `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : undefined,
  };
}

export function registerBulkSMSRoutes(app: Express): void {
  // Send bulk SMS
  app.post("/api/bulk-sms/send", async (req: Request, res: Response) => {
    try {
      const schema = z.object({
        message: z.string().min(1).max(1600),
        customerIds: z.array(z.number()).min(1),
        zoneId: z.number().optional(),
      });

      const { message, customerIds, zoneId } = schema.parse(req.body);

      // Fetch customers
      const customerList = await db
        .select({
          id: customers.id,
          firstName: customers.firstName,
          lastName: customers.lastName,
          primaryPhone: customers.primaryPhone,
          accountNumber: customers.accountNumber,
        })
        .from(customers)
        .where(inArray(customers.id, customerIds));

      if (customerList.length === 0) {
        return res.status(404).json({ message: "No customers found" });
      }

      // Send SMS to each customer
      const results = await Promise.allSettled(
        customerList.map(async (customer) => {
          // Replace template variables
          let personalizedMessage = message
            .replace(/{accountNumber}/g, customer.accountNumber || "N/A")
            .replace(/{firstName}/g, customer.firstName)
            .replace(/{lastName}/g, customer.lastName);

          const result = await sendSMS(customer.primaryPhone, personalizedMessage);
          return {
            customerId: customer.id,
            phone: customer.primaryPhone,
            success: result.success,
            messageId: result.messageId,
          };
        })
      );

      const sent = results.filter(r => r.status === "fulfilled" && r.value.success).length;
      const failed = results.length - sent;
      const sentTo = results
        .filter(r => r.status === "fulfilled" && r.value.success)
        .map(r => (r as PromiseFulfilledResult<any>).value.phone);

      // TODO: Store in database for history tracking
      // await db.insert(bulkSMSHistory).values({...});

      res.json({
        success: true,
        sentCount: sent,
        failedCount: failed,
        totalCount: customerList.length,
        sentTo,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: error.errors[0].message,
          field: error.errors[0].path.join("."),
        });
      }
      console.error("[Bulk SMS] Error:", error);
      res.status(500).json({ message: error.message || "Failed to send bulk SMS" });
    }
  });

  // Get send history
  app.get("/api/bulk-sms/history", async (req: Request, res: Response) => {
    try {
      // TODO: Fetch from database
      // For now, return empty array
      res.json([]);
    } catch (error: any) {
      console.error("[Bulk SMS] Error fetching history:", error);
      res.status(500).json({ message: error.message || "Failed to fetch history" });
    }
  });

  // Get SMS statistics
  app.get("/api/bulk-sms/stats", async (req: Request, res: Response) => {
    try {
      // TODO: Calculate from database
      res.json({
        totalSent: 0,
        totalFailed: 0,
        successRate: 0,
        lastSent: null,
      });
    } catch (error: any) {
      console.error("[Bulk SMS] Error fetching stats:", error);
      res.status(500).json({ message: error.message || "Failed to fetch stats" });
    }
  });
}

