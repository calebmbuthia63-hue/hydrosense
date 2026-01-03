import type { Express, Request, Response } from "express";
import { z } from "zod";
import { ussdService } from "../services/ussd_service";

const ussdRequestSchema = z.object({
  sessionId: z.string(),
  phoneNumber: z.string(),
  serviceCode: z.string(),
  text: z.string().optional().default(""),
});

export function registerUSSDRoutes(app: Express): void {
  /**
   * USSD callback endpoint for telecom providers
   * Supports both form-data and JSON requests
   */
  app.post("/api/ussd/callback", async (req: Request, res: Response) => {
    // Enhanced logging for debugging
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();
    
    console.log(`[USSD] [${requestId}] ===== NEW REQUEST =====`);
    console.log(`[USSD] [${requestId}] Timestamp: ${timestamp}`);
    console.log(`[USSD] [${requestId}] Method: ${req.method}`);
    console.log(`[USSD] [${requestId}] Path: ${req.path}`);
    console.log(`[USSD] [${requestId}] Headers:`, JSON.stringify(req.headers, null, 2));
    console.log(`[USSD] [${requestId}] Body (raw):`, JSON.stringify(req.body, null, 2));
    console.log(`[USSD] [${requestId}] Query:`, JSON.stringify(req.query, null, 2));
    console.log(`[USSD] [${requestId}] IP: ${req.ip || req.socket.remoteAddress}`);
    
    let requestData: any = {};

    try {
      // Handle different content types
      const contentType = req.headers['content-type'] || '';
      console.log(`[USSD] [${requestId}] Content-Type: ${contentType}`);

      // Africa's Talking sends form-urlencoded data
      // Handle different content types and field name variations
      if (contentType.includes('application/x-www-form-urlencoded') || !contentType.includes('application/json')) {
        // Form data (Africa's Talking format)
        requestData = {
          sessionId: req.body.sessionId || req.body.session_id || req.body.sessionId || '',
          phoneNumber: req.body.phoneNumber || req.body.phone_number || req.body.phone || '',
          serviceCode: req.body.serviceCode || req.body.service_code || req.body.serviceCode || '*384*24411#',
          text: req.body.text || req.body.input || req.body.text || "",
        };
        console.log(`[USSD] [${requestId}] Parsed as form-data (Africa's Talking format)`);
      } else if (contentType.includes('application/json')) {
        // JSON data
        requestData = {
          sessionId: req.body.sessionId || req.body.session_id || '',
          phoneNumber: req.body.phoneNumber || req.body.phone_number || req.body.phone || '',
          serviceCode: req.body.serviceCode || req.body.service_code || '*384*24411#',
          text: req.body.text || req.body.input || "",
        };
        console.log(`[USSD] [${requestId}] Parsed as JSON`);
      }
      
      // If still missing data, try query parameters (some providers use this)
      if (!requestData.sessionId && req.query.sessionId) {
        requestData.sessionId = req.query.sessionId as string;
      }
      if (!requestData.phoneNumber && req.query.phoneNumber) {
        requestData.phoneNumber = req.query.phoneNumber as string;
      }
      if (!requestData.serviceCode && req.query.serviceCode) {
        requestData.serviceCode = req.query.serviceCode as string;
      }
      if (!requestData.text && req.query.text) {
        requestData.text = req.query.text as string;
      }

      console.log(`[USSD] [${requestId}] Parsed request data:`, JSON.stringify(requestData, null, 2));

      // Validate request - make serviceCode optional for Africa's Talking
      // They sometimes don't send it in the callback
      const validatedRequest = {
        sessionId: requestData.sessionId || `session_${Date.now()}`,
        phoneNumber: requestData.phoneNumber || '',
        serviceCode: requestData.serviceCode || '*384*24411#',
        text: requestData.text || "",
      };
      
      // Validate required fields
      if (!validatedRequest.sessionId || !validatedRequest.phoneNumber) {
        console.error(`[USSD] [${requestId}] Missing required fields:`, validatedRequest);
        res.setHeader('Content-Type', 'text/plain');
        res.send("END Invalid request. Missing required parameters.");
        return;
      }
      
      const validated = ussdRequestSchema.parse(validatedRequest);
      console.log(`[USSD] [${requestId}] Validation passed`);

      // Process USSD request
      const response = await ussdService.processRequest(validated);
      console.log(`[USSD] [${requestId}] Response generated:`, response.response.substring(0, 100) + '...');

      // Return USSD response (plain text)
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Request-ID', requestId);
      res.send(response.response);
      
      console.log(`[USSD] [${requestId}] ===== REQUEST COMPLETED =====`);
    } catch (error: any) {
      console.error(`[USSD] [${requestId}] ERROR:`, error);
      console.error(`[USSD] [${requestId}] Error stack:`, error.stack);
      
      if (error instanceof z.ZodError) {
        console.error(`[USSD] [${requestId}] Validation errors:`, error.errors);
        res.status(400).json({ 
          error: "Invalid request", 
          details: error.errors,
          requestId,
          receivedData: requestData || {}
        });
        return;
      }

      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('X-Request-ID', requestId);
      res.send("END Service temporarily unavailable. Please try again later.");
      console.log(`[USSD] [${requestId}] ===== REQUEST FAILED =====`);
    }
  });

  /**
   * Test USSD flow (for development)
   */
  app.get("/api/ussd/test", async (req: Request, res: Response) => {
    try {
      const schema = z.object({
        phone: z.string(),
        session: z.string().optional().default(`test_${Date.now()}`),
        input: z.string().optional().default(""),
        serviceCode: z.string().optional().default("*384*24411#"),
      });

      const { phone, session, input, serviceCode } = schema.parse(req.query);

      const testRequest = {
        sessionId: session,
        phoneNumber: phone,
        serviceCode: serviceCode,
        text: input,
      };

      const response = await ussdService.processRequest(testRequest);

      res.json({
        request: testRequest,
        response: response.response,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid parameters", details: error.errors });
        return;
      }

      res.status(500).json({ error: error.message });
    }
  });

  /**
   * Health check endpoint
   */
  app.get("/api/ussd/health", async (req: Request, res: Response) => {
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      service: "Turkana USSD Service",
      code: "*384*24411#",
      callbackUrl: "/api/ussd/callback",
    });
  });

  /**
   * Webhook verification endpoint (for some telecom providers)
   * Some providers send GET requests to verify the endpoint
   */
  app.get("/api/ussd/callback", async (req: Request, res: Response) => {
    console.log("[USSD] GET request received (verification):", req.query);
    res.json({
      status: "ok",
      message: "USSD callback endpoint is active",
      code: "*384*24411#",
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Echo endpoint for testing (returns what was sent)
   */
  app.post("/api/ussd/echo", async (req: Request, res: Response) => {
    console.log("[USSD] Echo request received");
    res.json({
      method: req.method,
      headers: req.headers,
      body: req.body,
      query: req.query,
      timestamp: new Date().toISOString(),
    });
  });
}

