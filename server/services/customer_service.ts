import { db } from "../db";
import { customers, customerAccounts } from "@shared/schema";
import { eq, and, or } from "drizzle-orm";
import { log } from "../index";

/**
 * Validate Kenyan National ID format
 * Format: 8 digits (old format) or 1 letter + 8 digits (new format)
 */
export function validateKenyanID(nationalId: string): boolean {
  // Remove any spaces or dashes
  const cleaned = nationalId.replace(/[\s-]/g, "");
  
  // Old format: 8 digits (e.g., 12345678)
  // New format: 1 letter + 8 digits (e.g., A12345678)
  const oldFormat = /^\d{8}$/;
  const newFormat = /^[A-Z]\d{8}$/;
  
  return oldFormat.test(cleaned) || newFormat.test(cleaned.toUpperCase());
}

/**
 * Generate unique Turkana account number
 * Format: TUR-ACC-YYYY-TYPE-XXXXXX
 */
export function generateTurkanaAccountNumber(customerType: string = "individual"): string {
  const year = new Date().getFullYear();
  const prefix = "TUR-ACC";
  
  // Type codes
  const typeCodes: Record<string, string> = {
    individual: "IND",
    company: "COM",
    institution: "INS",
    government: "GOV",
  };
  
  const typeCode = typeCodes[customerType] || "IND";
  
  // Generate sequential number (6 digits)
  const sequential = Math.floor(Math.random() * 900000 + 100000).toString().padStart(6, "0");
  
  return `${prefix}-${year}-${typeCode}-${sequential}`;
}

/**
 * Generate unique account number and ensure it doesn't exist
 */
export async function generateUniqueAccountNumber(customerType: string = "individual"): Promise<string> {
  let accountNumber = generateTurkanaAccountNumber(customerType);
  let attempts = 0;
  const maxAttempts = 100;

  while (attempts < maxAttempts) {
    const existing = await db
      .select()
      .from(customers)
      .where(eq(customers.accountNumber, accountNumber))
      .limit(1);

    if (existing.length === 0) {
      return accountNumber;
    }

    accountNumber = generateTurkanaAccountNumber(customerType);
    attempts++;
  }

  throw new Error("Failed to generate unique account number after multiple attempts");
}

/**
 * Customer Service
 */
export class CustomerService {
  /**
   * Register a new customer
   */
  async registerCustomer(data: {
    firstName: string;
    lastName: string;
    nationalId?: string;
    primaryPhone: string;
    email?: string;
    physicalAddress?: string;
    customerType?: string;
    customerCategory?: string;
    discountRate?: number;
    languagePreference?: string;
    createdBy?: number;
  }): Promise<{
    id: number;
    accountNumber: string;
    message: string;
    welcomeSmsSent: boolean;
  }> {
    // Validate national ID if provided
    if (data.nationalId && !validateKenyanID(data.nationalId)) {
      throw new Error("Invalid Kenyan National ID format");
    }

    // Check if customer already exists
    const conditions = [];
    if (data.nationalId) {
      conditions.push(eq(customers.nationalId, data.nationalId));
    }
    if (data.primaryPhone) {
      conditions.push(eq(customers.primaryPhone, data.primaryPhone));
    }

    if (conditions.length > 0) {
      const existing = await db
        .select()
        .from(customers)
        .where(or(...conditions))
        .limit(1);

      if (existing.length > 0) {
        throw new Error("Customer with same ID or phone already exists");
      }
    }

    // Generate account number
    const accountNumber = await generateUniqueAccountNumber(data.customerType || "individual");

    // Create customer
    const [customer] = await db
      .insert(customers)
      .values({
        firstName: data.firstName,
        lastName: data.lastName,
        nationalId: data.nationalId || null,
        primaryPhone: data.primaryPhone,
        email: data.email || null,
        physicalAddress: data.physicalAddress || null,
        customerType: data.customerType || "individual",
        customerCategory: data.customerCategory || "domestic",
        accountNumber,
        discountRate: data.discountRate?.toString() || "0.00",
        languagePreference: data.languagePreference || "en",
        createdBy: data.createdBy || null,
        registrationDate: new Date(),
        verificationStatus: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    // Create initial account
    const [account] = await db
      .insert(customerAccounts)
      .values({
        customerId: customer.id,
        accountNumber,
        accountType: "combined",
        status: "active",
        openingBalance: "0.00",
        currentBalance: "0.00",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    log(`[Customer Service] Registered customer: ${data.firstName} ${data.lastName} (${accountNumber})`);

    // TODO: Send welcome SMS
    // const welcomeSmsSent = await sendCustomerWelcomeSMS(
    //   customer.primaryPhone,
    //   `${customer.firstName} ${customer.lastName}`,
    //   accountNumber
    // );

    return {
      id: customer.id,
      accountNumber,
      message: "Customer registered successfully",
      welcomeSmsSent: false, // Set to true when SMS is implemented
    };
  }

  /**
   * Get customer by ID
   */
  async getCustomerById(id: number) {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1);

    return customer;
  }

  /**
   * Get customer by account number
   */
  async getCustomerByAccountNumber(accountNumber: string) {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.accountNumber, accountNumber))
      .limit(1);

    return customer;
  }

  /**
   * Get customer by national ID
   */
  async getCustomerByNationalId(nationalId: string) {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.nationalId, nationalId))
      .limit(1);

    return customer;
  }

  /**
   * Get customer by phone
   */
  async getCustomerByPhone(phone: string) {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.primaryPhone, phone))
      .limit(1);

    return customer;
  }

  /**
   * Get all customers with filters
   */
  async getAllCustomers(filters?: {
    customerType?: string;
    customerCategory?: string;
    ward?: string;
    verificationStatus?: string;
  }) {
    let query = db.select().from(customers);

    if (filters) {
      const conditions = [];
      if (filters.customerType) {
        conditions.push(eq(customers.customerType, filters.customerType));
      }
      if (filters.customerCategory) {
        conditions.push(eq(customers.customerCategory, filters.customerCategory));
      }
      if (filters.verificationStatus) {
        conditions.push(eq(customers.verificationStatus, filters.verificationStatus));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
    }

    return await query;
  }

  /**
   * Update customer
   */
  async updateCustomer(id: number, updates: Partial<typeof customers.$inferInsert>) {
    const [updated] = await db
      .update(customers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();

    return updated;
  }

  /**
   * Verify customer
   */
  async verifyCustomer(id: number, verifiedBy: number, status: "verified" | "rejected" = "verified") {
    const [updated] = await db
      .update(customers)
      .set({
        verificationStatus: status,
        verificationDate: new Date(),
        verifiedBy,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))
      .returning();

    return updated;
  }

  /**
   * Get customer accounts
   */
  async getCustomerAccounts(customerId: number) {
    return await db
      .select()
      .from(customerAccounts)
      .where(eq(customerAccounts.customerId, customerId));
  }

  /**
   * Create customer account
   */
  async createCustomerAccount(data: {
    customerId: number;
    accountType: string;
    propertyId?: number;
    preferredPaymentMethod?: string;
  }) {
    // Get customer to use their account number as base
    const customer = await this.getCustomerById(data.customerId);
    if (!customer) {
      throw new Error("Customer not found");
    }

    // Generate unique account number for this account
    const accountNumber = await generateUniqueAccountNumber(customer.customerType || "individual");

    const [account] = await db
      .insert(customerAccounts)
      .values({
        customerId: data.customerId,
        propertyId: data.propertyId || null,
        accountNumber,
        accountType: data.accountType,
        status: "active",
        openingBalance: "0.00",
        currentBalance: "0.00",
        preferredPaymentMethod: data.preferredPaymentMethod || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return account;
  }
}

export const customerService = new CustomerService();

