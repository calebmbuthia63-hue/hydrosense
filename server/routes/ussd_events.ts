import type { Express, Request, Response } from "express";
import { z } from "zod";

/**
 * USSD Events/Webhook endpoint
 * Some telecom providers send status updates, delivery reports, and other events
 * to a separate events URL
 */
export function registerUSSDEventsRoutes(app: Express): void {
  /**
   * Events/Webhook endpoint for USSD status updates
   * Handles delivery reports, status updates, and other events from telecom providers
   */
  app.post("/api/ussd/events", async (req: Request, res: Response) => {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();
    
    console.log(`[USSD Events] [${eventId}] ===== NEW EVENT =====`);
    console.log(`[USSD Events] [${eventId}] Timestamp: ${timestamp}`);
    console.log(`[USSD Events] [${eventId}] Method: ${req.method}`);
    console.log(`[USSD Events] [${eventId}] Headers:`, JSON.stringify(req.headers, null, 2));
    console.log(`[USSD Events] [${eventId}] Body:`, JSON.stringify(req.body, null, 2));
    console.log(`[USSD Events] [${eventId}] Query:`, JSON.stringify(req.query, null, 2));
    console.log(`[USSD Events] [${eventId}] IP: ${req.ip || req.socket.remoteAddress}`);
    
    try {
      // Handle different event types
      const eventType = req.body.eventType || req.body.event_type || req.body.type || 'unknown';
      const sessionId = req.body.sessionId || req.body.session_id || req.body.sessionId;
      const phoneNumber = req.body.phoneNumber || req.body.phone_number || req.body.phone;
      const status = req.body.status || req.body.deliveryStatus || req.body.delivery_status;
      const message = req.body.message || req.body.description || '';
      
      console.log(`[USSD Events] [${eventId}] Event Type: ${eventType}`);
      console.log(`[USSD Events] [${eventId}] Session ID: ${sessionId}`);
      console.log(`[USSD Events] [${eventId}] Phone: ${phoneNumber}`);
      console.log(`[USSD Events] [${eventId}] Status: ${status}`);
      
      // Process different event types
      switch (eventType.toLowerCase()) {
        case 'delivery_report':
        case 'delivery_status':
        case 'status_update':
          // Handle delivery status updates
          await handleDeliveryStatus({
            eventId,
            sessionId,
            phoneNumber,
            status,
            message,
            timestamp,
          });
          break;
        
        case 'session_start':
        case 'session_started':
          // Handle session start events
          await handleSessionStart({
            eventId,
            sessionId,
            phoneNumber,
            timestamp,
          });
          break;
        
        case 'session_end':
        case 'session_ended':
        case 'session_timeout':
          // Handle session end events
          await handleSessionEnd({
            eventId,
            sessionId,
            phoneNumber,
            timestamp,
          });
          break;
        
        case 'error':
        case 'error_report':
          // Handle error events
          await handleErrorEvent({
            eventId,
            sessionId,
            phoneNumber,
            message,
            timestamp,
          });
          break;
        
        default:
          // Log unknown event types
          console.log(`[USSD Events] [${eventId}] Unknown event type: ${eventType}`);
          // Still acknowledge receipt
      }
      
      // Always acknowledge receipt (important for telecom providers)
      res.status(200).json({
        status: 'received',
        eventId,
        timestamp,
        message: 'Event received successfully',
      });
      
      console.log(`[USSD Events] [${eventId}] ===== EVENT PROCESSED =====`);
    } catch (error: any) {
      console.error(`[USSD Events] [${eventId}] ERROR:`, error);
      console.error(`[USSD Events] [${eventId}] Error stack:`, error.stack);
      
      // Still acknowledge receipt to prevent retries
      res.status(200).json({
        status: 'received',
        eventId,
        timestamp,
        error: 'Event received but processing failed',
      });
    }
  });

  /**
   * GET endpoint for events URL verification
   * Some providers send GET requests to verify the endpoint
   */
  app.get("/api/ussd/events", async (req: Request, res: Response) => {
    console.log("[USSD Events] GET request received (verification):", req.query);
    res.json({
      status: "ok",
      message: "USSD events endpoint is active",
      timestamp: new Date().toISOString(),
      endpoint: "/api/ussd/events",
    });
  });
}

// Event handlers (to be implemented based on your needs)

async function handleDeliveryStatus(data: {
  eventId: string;
  sessionId?: string;
  phoneNumber?: string;
  status?: string;
  message?: string;
  timestamp: string;
}) {
  console.log(`[USSD Events] Handling delivery status:`, data);
  // TODO: Store delivery status in database
  // TODO: Update session status
  // TODO: Send notifications if needed
}

async function handleSessionStart(data: {
  eventId: string;
  sessionId?: string;
  phoneNumber?: string;
  timestamp: string;
}) {
  console.log(`[USSD Events] Handling session start:`, data);
  // TODO: Log session start
  // TODO: Initialize session tracking
}

async function handleSessionEnd(data: {
  eventId: string;
  sessionId?: string;
  phoneNumber?: string;
  timestamp: string;
}) {
  console.log(`[USSD Events] Handling session end:`, data);
  // TODO: Clean up session
  // TODO: Log session completion
}

async function handleErrorEvent(data: {
  eventId: string;
  sessionId?: string;
  phoneNumber?: string;
  message?: string;
  timestamp: string;
}) {
  console.log(`[USSD Events] Handling error event:`, data);
  // TODO: Log errors
  // TODO: Alert administrators
  // TODO: Update error tracking
}

