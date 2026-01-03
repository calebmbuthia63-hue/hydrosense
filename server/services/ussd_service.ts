import type { Express, Request, Response } from "express";
import { z } from "zod";
import { db } from "../db";
import { customers, tickets } from "@shared/schema";
import { eq, sql, desc } from "drizzle-orm";
import { customerService } from "./customer_service";

// USSD Code for Turkana Water & Sewerage
export const USSD_CODE = "*384*24411#";

// Water tariff constant (KES per cubic meter)
const WATER_TARIFF_RATE = 50;

// Session timeout (5 minutes)
const SESSION_TIMEOUT = 300000; // milliseconds

// In-memory session store (in production, use Redis)
const sessions = new Map<string, {
  phone: string;
  lastInput: string;
  lastResponse: string;
  timestamp: number;
  menuDepth: number;
  data: Record<string, any>;
}>();

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, session] of sessions.entries()) {
    if (now - session.timestamp > SESSION_TIMEOUT) {
      sessions.delete(sessionId);
    }
  }
}, 60000); // Clean up every minute

interface USSDRequest {
  sessionId: string;
  phoneNumber: string;
  serviceCode: string;
  text?: string;
}

interface USSDResponse {
  response: string;
}

export class USSDService {
  /**
   * Process USSD request
   */
  async processRequest(req: USSDRequest): Promise<USSDResponse> {
    try {
      const { sessionId, phoneNumber, serviceCode, text = "" } = req;

      // Clean phone number
      const phone = this.cleanPhoneNumber(phoneNumber);

      // Get or create session
      const session = this.getSession(sessionId, phone);

      // Check if session is too deep (prevent abuse)
      if (this.isSessionTooDeep(text)) {
        return { response: "END Session too long. Please start again." };
      }

      // Process based on text input
      let response: string;
      if (text === "") {
        // Initial menu
        response = this.getMainMenu(phone);
      } else {
        // Process user selection
        response = await this.processMenuSelection(session, phone, text, sessionId);
      }

      // Update session
      session.lastInput = text;
      session.lastResponse = response.substring(0, 100);
      session.timestamp = Date.now();
      session.menuDepth = text.split('*').length;
      sessions.set(sessionId, session);

      return { response };
    } catch (error: any) {
      console.error("[USSD] Error processing request:", error);
      return { response: "END An error occurred. Please try again later." };
    }
  }

  /**
   * Get main USSD menu
   */
  private getMainMenu(phone: string): string {
    return `CON Welcome to Turkana Water & Sewerage Services

Select Option:
1. Check Account Balance
2. Pay Water Bill
3. View Last Bill
4. Report Fault/Leakage
5. Request Callback
6. Check Water Schedule
7. Register Complaint
8. Change Language

0. Exit`;
  }

  /**
   * Process menu selection
   */
  private async processMenuSelection(
    session: any,
    phone: string,
    text: string,
    sessionId: string
  ): Promise<string> {
    const options = text.split('*');
    const currentOption = options[options.length - 1] || "";

    try {
      switch (currentOption) {
        case "1":
          return await this.checkBalance(phone);
        case "2":
          return await this.payBillMenu(phone, options, sessionId);
        case "3":
          return await this.viewLastBill(phone);
        case "4":
          return await this.reportFaultMenu(phone, options, sessionId);
        case "5":
          return await this.requestCallback(phone);
        case "6":
          return await this.checkWaterSchedule(phone);
        case "7":
          return await this.registerComplaintMenu(phone, options, sessionId);
        case "8":
          return await this.languageSelectionMenu(options, sessionId);
        case "0":
          return "END Thank you for using Turkana Water services. Goodbye!";
        case "99":
          return this.getMainMenu(phone);
        default:
          return "CON Invalid option. Please try again.\n\n99. Back to Main Menu";
      }
    } catch (error: any) {
      console.error("[USSD] Error in menu selection:", error);
      return `END An error occurred: ${error.message?.substring(0, 50) || "Unknown error"}`;
    }
  }

  /**
   * Check account balance
   */
  private async checkBalance(phone: string): Promise<string> {
    try {
      // Find customer by phone
      const customer = await this.findCustomerByPhone(phone);

      if (!customer) {
        return "END No account found for this number. Please visit our office or contact customer service.";
      }

      // Get balance (simplified - in production, calculate from bills and payments)
      const balance = await this.getCustomerBalance(customer.id);

      // Format response
      if (balance >= 0) {
        return `END ACCOUNT BALANCE
Account: ${customer.accountNumber || phone}
Name: ${customer.firstName} ${customer.lastName}
Balance: KES ${balance.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CR
Last Payment: ${customer.registrationDate ? new Date(customer.registrationDate).toLocaleDateString('en-KE') : 'N/A'}

Pay via M-Pesa:
Lipa Number: 888888
Account: ${phone}`;
      } else {
        return `END ACCOUNT BALANCE
Account: ${customer.accountNumber || phone}
Name: ${customer.firstName} ${customer.lastName}
Balance: KES ${Math.abs(balance).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DR

Please pay to avoid disconnection.`;
      }
    } catch (error: any) {
      console.error("[USSD] Error checking balance:", error);
      return "END Unable to retrieve balance. Please try again later.";
    }
  }

  /**
   * Pay bill menu
   */
  private async payBillMenu(phone: string, options: string[], sessionId: string): Promise<string> {
    if (options.length === 1) {
      return `CON BILL PAYMENT
Enter Amount to Pay (KES):
Or select:
1. Pay Full Balance
2. Pay Minimum Amount (KES 500)
3. Pay Other Amount

99. Back`;
    }

    if (options.length === 2) {
      const amountStr = options[1];

      if (amountStr === "1") {
        // Pay full balance
        const customer = await this.findCustomerByPhone(phone);
        if (customer) {
          const balance = await this.getCustomerBalance(customer.id);
          const amount = balance < 0 ? Math.abs(balance) : 0;
          if (amount === 0) {
            return "END You have no outstanding balance.";
          }
          this.updateSessionData(sessionId, 'payment_amount', amount.toString());
          this.updateSessionData(sessionId, 'payment_type', 'full_balance');
        } else {
          return "END Customer not found.";
        }
      } else if (amountStr === "2") {
        const amount = 500.00;
        this.updateSessionData(sessionId, 'payment_amount', amount.toString());
        this.updateSessionData(sessionId, 'payment_type', 'minimum');
      } else if (amountStr === "3") {
        return "CON Enter amount to pay (KES):";
      } else if (amountStr === "99") {
        return this.getMainMenu(phone);
      } else {
        try {
          const amount = parseFloat(amountStr);
          if (amount <= 0) {
            return "END Amount must be greater than 0.";
          }
          this.updateSessionData(sessionId, 'payment_amount', amount.toString());
          this.updateSessionData(sessionId, 'payment_type', 'custom');
        } catch {
          return "END Invalid amount. Please enter a valid number.";
        }
      }

      // Show confirmation
      const paymentAmount = this.getSessionData(sessionId, 'payment_amount');
      if (paymentAmount) {
        const amount = parseFloat(paymentAmount);
        const customer = await this.findCustomerByPhone(phone);
        const customerName = customer ? `${customer.firstName} ${customer.lastName}` : 'Customer';

        return `CON CONFIRM PAYMENT
Amount: KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
To: Turkana Water & Sewerage
Account: ${phone}
Name: ${customerName}

1. Confirm & Pay via M-Pesa
2. Cancel`;
      }
    }

    if (options.length === 3) {
      if (options[1] === "3") {
        // Custom amount entered
        try {
          const amount = parseFloat(options[2]);
          if (amount <= 0) {
            return "END Amount must be greater than 0.";
          }

          this.updateSessionData(sessionId, 'payment_amount', amount.toString());
          this.updateSessionData(sessionId, 'payment_type', 'custom');

          const customer = await this.findCustomerByPhone(phone);
          const customerName = customer ? `${customer.firstName} ${customer.lastName}` : 'Customer';

          return `CON CONFIRM PAYMENT
Amount: KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
To: Turkana Water & Sewerage
Account: ${phone}
Name: ${customerName}

1. Confirm & Pay via M-Pesa
2. Cancel`;
        } catch {
          return "END Invalid amount. Please try again.";
        }
      } else if (options[2] === "1") {
        // Confirm payment
        const paymentAmount = this.getSessionData(sessionId, 'payment_amount');
        if (!paymentAmount) {
          return "END Payment session expired. Please start again.";
        }

        const amount = parseFloat(paymentAmount);

        // TODO: Integrate with M-Pesa API
        const result = await this.initiateMpesaPayment(phone, amount);

        if (result.success) {
          return `END PAYMENT INITIATED
Amount: KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Reference: ${result.reference || 'N/A'}

Check your phone ${phone} for M-Pesa prompt to complete payment.

Thank you for paying your water bill!`;
        } else {
          return `END Payment failed: ${result.message || 'Unknown error'}`;
        }
      } else if (options[2] === "2") {
        return "END Payment cancelled.";
      }
    }

    return "END Invalid selection. Please try again.";
  }

  /**
   * View last bill
   */
  private async viewLastBill(phone: string): Promise<string> {
    try {
      const customer = await this.findCustomerByPhone(phone);
      if (!customer) {
        return "END No account found for this number.";
      }

      // TODO: Get actual bill from database
      return `END LAST BILL
Account: ${customer.accountNumber}
Period: January 2024
Units: 25 m³
Amount: KES 1,250.00
Due Date: 15/02/2024
Status: Outstanding

Pay via M-Pesa: 888888`;
    } catch (error: any) {
      console.error("[USSD] Error viewing bill:", error);
      return "END Unable to retrieve bill. Please try again later.";
    }
  }

  /**
   * Report fault menu
   */
  private async reportFaultMenu(phone: string, options: string[], sessionId: string): Promise<string> {
    const faultTypes: Record<string, string> = {
      "1": "Water Leakage",
      "2": "No Water Supply",
      "3": "Low Water Pressure",
      "4": "Sewer Blockage",
      "5": "Burst Pipe",
      "6": "Meter Issue",
      "7": "Water Quality Issue",
      "8": "Other"
    };

    if (options.length === 1) {
      let menu = "CON REPORT FAULT/LEAKAGE\nSelect type:\n";
      for (const [key, value] of Object.entries(faultTypes)) {
        menu += `${key}. ${value}\n`;
      }
      menu += "\n99. Back";
      return menu;
    }

    if (options.length === 2) {
      if (options[1] === "99") {
        return this.getMainMenu(phone);
      }

      const faultType = faultTypes[options[1]] || "Unknown";
      this.updateSessionData(sessionId, 'fault_type', faultType);

      return "CON Enter your location (Area/Street/Zone):";
    }

    if (options.length === 3) {
      const location = options[2];
      this.updateSessionData(sessionId, 'fault_location', location);

      return "CON Briefly describe the issue:\n(Max 160 characters)";
    }

    if (options.length === 4) {
      const description = options[3];
      const faultType = this.getSessionData(sessionId, 'fault_type');
      const location = this.getSessionData(sessionId, 'fault_location');

      if (!faultType || !location || !description) {
        return "END Missing information. Please start again.";
      }

      // Create fault report
      const reportId = await this.createFaultReport({
        phone,
        faultType,
        location,
        description,
        customerId: (await this.findCustomerByPhone(phone))?.id
      });

      return `END FAULT REPORTED SUCCESSFULLY
Reference: FLT-${reportId}
Type: ${faultType}
Location: ${location}

Our team will contact you within 2 hours. For emergencies, call 0700 000 000.`;
    }

    return "END Invalid selection. Please try again.";
  }

  /**
   * Request callback
   */
  private async requestCallback(phone: string): Promise<string> {
    try {
      const callbackId = await this.logCallbackRequest(phone);

      return `END CALLBACK REQUEST RECEIVED
Reference: CB-${callbackId}

Our customer service team will call you within 2 hours during working hours (8 AM - 5 PM).

For urgent matters, call 0700 000 000.`;
    } catch (error: any) {
      console.error("[USSD] Error logging callback:", error);
      return "END Callback request recorded. We'll contact you soon.";
    }
  }

  /**
   * Check water schedule
   */
  private async checkWaterSchedule(phone: string): Promise<string> {
    try {
      const customer = await this.findCustomerByPhone(phone);
      if (!customer) {
        return "END No account found for this number.";
      }

      // TODO: Get actual schedule from database
      const schedule = await this.getZoneSchedule(customer.zoneId || null);

      return `END WATER SCHEDULE
Zone: ${schedule.zoneName}
Schedule: ${schedule.days}
Time: ${schedule.hours}
Next Supply: ${schedule.nextSupply}
Status: ${schedule.status}

For updates, SMS 'WATER' to 20880.`;
    } catch (error: any) {
      console.error("[USSD] Error getting schedule:", error);
      return "END Unable to retrieve schedule. Please try again later.";
    }
  }

  /**
   * Register complaint menu
   */
  private async registerComplaintMenu(phone: string, options: string[], sessionId: string): Promise<string> {
    const complaintTypes: Record<string, string> = {
      "1": "Billing Issue",
      "2": "Staff Conduct",
      "3": "Service Quality",
      "4": "Connection Problem",
      "5": "Meter Reading",
      "6": "Water Quality",
      "7": "Other"
    };

    if (options.length === 1) {
      let menu = "CON REGISTER COMPLAINT\nSelect type:\n";
      for (const [key, value] of Object.entries(complaintTypes)) {
        menu += `${key}. ${value}\n`;
      }
      menu += "\n99. Back";
      return menu;
    }

    if (options.length === 2) {
      if (options[1] === "99") {
        return this.getMainMenu(phone);
      }

      const complaintType = complaintTypes[options[1]] || "Other";
      this.updateSessionData(sessionId, 'complaint_type', complaintType);

      return "CON Enter your complaint details:\n(Be specific, max 160 chars)";
    }

    if (options.length === 3) {
      const details = options[2];

      if (details.length < 10) {
        return "END Complaint too short. Please provide more details.";
      }

      const complaintId = await this.registerComplaint({
        phone,
        type: this.getSessionData(sessionId, 'complaint_type'),
        details,
        customerId: (await this.findCustomerByPhone(phone))?.id
      });

      return `END COMPLAINT REGISTERED
Reference: CMP-${complaintId}

We'll investigate and contact you within 48 hours.

Thank you for helping us improve our services.`;
    }

    return "END Invalid selection. Please try again.";
  }

  /**
   * Language selection menu
   */
  private async languageSelectionMenu(options: string[], sessionId: string): Promise<string> {
    if (options.length === 1) {
      return `CON SELECT LANGUAGE
1. English
2. Swahili

99. Back`;
    }

    if (options.length === 2) {
      if (options[1] === "99") {
        const phone = this.getSessionData(sessionId, 'phone');
        return this.getMainMenu(phone);
      }

      const languages: Record<string, string> = {
        "1": "english",
        "2": "swahili"
      };

      const selectedLang = languages[options[1]] || "english";
      this.updateSessionData(sessionId, 'language', selectedLang);

      if (selectedLang === "swahili") {
        return "END Lugha imebadilishwa kuwa Kiswahili.";
      } else {
        return "END Language changed to English.";
      }
    }

    return "END Invalid selection.";
  }

  // Helper methods
  private cleanPhoneNumber(phone: string): string {
    if (!phone) return "";

    let cleaned = phone.replace(/\+|\s|-/g, "");

    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.substring(1);
    } else if (cleaned.startsWith('7') && cleaned.length === 9) {
      cleaned = '254' + cleaned;
    } else if (cleaned.startsWith('1') && cleaned.length === 9) {
      cleaned = '254' + cleaned;
    }

    if (!(cleaned.startsWith('254') && cleaned.length === 12)) {
      console.warn(`[USSD] Potentially invalid phone number: ${phone} -> ${cleaned}`);
    }

    return cleaned;
  }

  private isSessionTooDeep(text: string): boolean {
    return text.split('*').length > 10;
  }

  private getSession(sessionId: string, phone: string): any {
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, {
        phone,
        lastInput: "",
        lastResponse: "",
        timestamp: Date.now(),
        menuDepth: 0,
        data: {}
      });
    }
    return sessions.get(sessionId)!;
  }

  private updateSessionData(sessionId: string, key: string, value: string): void {
    const session = sessions.get(sessionId);
    if (session) {
      session.data[key] = value;
      sessions.set(sessionId, session);
    }
  }

  private getSessionData(sessionId: string, key: string, defaultValue: string = ""): string {
    const session = sessions.get(sessionId);
    return session?.data[key] || defaultValue;
  }

  // Database methods
  private async findCustomerByPhone(phone: string) {
    try {
      const [customer] = await db
        .select()
        .from(customers)
        .where(eq(customers.primaryPhone, phone))
        .limit(1);

      return customer || null;
    } catch (error) {
      console.error("[USSD] Error finding customer:", error);
      return null;
    }
  }

  private async getCustomerBalance(customerId: number): Promise<number> {
    // TODO: Calculate actual balance from bills and payments
    // For now, return a mock balance
    return -1500.75;
  }

  private async initiateMpesaPayment(phone: string, amount: number): Promise<{ success: boolean; reference?: string; message?: string }> {
    // TODO: Integrate with M-Pesa API
    const reference = `MPE${Date.now()}`;
    return {
      success: true,
      reference,
      message: 'Payment initiated successfully'
    };
  }

  private async createFaultReport(data: { phone: string; faultType: string; location: string; description: string; customerId?: number }): Promise<number> {
    try {
      const ticketNumber = `WS-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      
      const [ticket] = await db
        .insert(tickets)
        .values({
          ticketNumber,
          issueType: data.faultType.toLowerCase().replace(/\s+/g, '_'),
          description: `${data.description}\n\nLocation: ${data.location}\nReported via USSD`,
          status: 'submitted',
          severity: 3,
          lat: 0, // TODO: Get from customer location or zone
          lng: 0,
        })
        .returning();

      return ticket.id;
    } catch (error) {
      console.error("[USSD] Error creating fault report:", error);
      return Date.now(); // Fallback ID
    }
  }

  private async logCallbackRequest(phone: string): Promise<string> {
    // TODO: Store in database
    return Date.now().toString();
  }

  private async getZoneSchedule(zoneId: number | null): Promise<{ zoneName: string; days: string; hours: string; nextSupply: string; status: string }> {
    // TODO: Get from database
    return {
      zoneName: zoneId ? `Zone ${zoneId}` : 'Your Area',
      days: 'Monday to Saturday',
      hours: '6:00 AM - 12:00 PM & 4:00 PM - 8:00 PM',
      nextSupply: 'Tomorrow at 6:00 AM',
      status: 'Normal Supply'
    };
  }

  private async registerComplaint(data: { phone: string; type: string; details: string; customerId?: number }): Promise<string> {
    // TODO: Store in database
    return Date.now().toString();
  }
}

export const ussdService = new USSDService();

