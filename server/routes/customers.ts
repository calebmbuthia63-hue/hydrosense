import type { Express } from "express";
import { z } from "zod";
import { customerService, validateKenyanID } from "../services/customer_service";
import { log } from "../index";

export function registerCustomerRoutes(app: Express): void {
  // Register new customer
  app.post("/api/customers/register", async (req, res) => {
    try {
      const schema = z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        nationalId: z.string().optional(),
        primaryPhone: z.string().min(10),
        email: z.string().email().optional(),
        physicalAddress: z.string().optional(),
        customerType: z.enum(["individual", "company", "institution", "government"]).default("individual"),
        customerCategory: z.enum(["domestic", "commercial", "industrial", "institutional", "public", "special"]).default("domestic"),
        discountRate: z.number().optional(),
        languagePreference: z.enum(["en", "sw"]).default("en"),
        createdBy: z.number().optional(),
      });

      const input = schema.parse(req.body);

      // Validate national ID if provided
      if (input.nationalId && !validateKenyanID(input.nationalId)) {
        return res.status(400).json({
          message: "Invalid Kenyan National ID format",
        });
      }

      const result = await customerService.registerCustomer(input);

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

  // Get all customers
  app.get("/api/customers", async (req, res) => {
    try {
      const filters = {
        customerType: req.query.customerType as string | undefined,
        customerCategory: req.query.customerCategory as string | undefined,
        verificationStatus: req.query.verificationStatus as string | undefined,
      };

      const customers = await customerService.getAllCustomers(filters);
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get customer by ID
  app.get("/api/customers/:id", async (req, res) => {
    try {
      const customer = await customerService.getCustomerById(Number(req.params.id));
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get customer by account number
  app.get("/api/customers/account/:accountNumber", async (req, res) => {
    try {
      const customer = await customerService.getCustomerByAccountNumber(req.params.accountNumber);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get customer by national ID
  app.get("/api/customers/national-id/:nationalId", async (req, res) => {
    try {
      const customer = await customerService.getCustomerByNationalId(req.params.nationalId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get customer by phone
  app.get("/api/customers/phone/:phone", async (req, res) => {
    try {
      const customer = await customerService.getCustomerByPhone(req.params.phone);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update customer
  app.put("/api/customers/:id", async (req, res) => {
    try {
      const schema = z.object({
        firstName: z.string().min(1).optional(),
        lastName: z.string().min(1).optional(),
        email: z.string().email().optional(),
        physicalAddress: z.string().optional(),
        customerCategory: z.enum(["domestic", "commercial", "industrial", "institutional", "public", "special"]).optional(),
        discountRate: z.number().optional(),
        languagePreference: z.enum(["en", "sw"]).optional(),
      });

      const input = schema.parse(req.body);
      const customer = await customerService.updateCustomer(Number(req.params.id), input);

      res.json(customer);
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

  // Verify customer
  app.post("/api/customers/:id/verify", async (req, res) => {
    try {
      const schema = z.object({
        verifiedBy: z.number(),
        status: z.enum(["verified", "rejected"]).default("verified"),
      });

      const input = schema.parse(req.body);
      const customer = await customerService.verifyCustomer(
        Number(req.params.id),
        input.verifiedBy,
        input.status
      );

      res.json(customer);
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

  // Get customer accounts
  app.get("/api/customers/:id/accounts", async (req, res) => {
    try {
      const accounts = await customerService.getCustomerAccounts(Number(req.params.id));
      res.json(accounts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Create customer account
  app.post("/api/customers/:id/accounts", async (req, res) => {
    try {
      const schema = z.object({
        accountType: z.enum(["water", "sewerage", "combined"]),
        propertyId: z.number().optional(),
        preferredPaymentMethod: z.string().optional(),
      });

      const input = schema.parse(req.body);
      const account = await customerService.createCustomerAccount({
        customerId: Number(req.params.id),
        ...input,
      });

      res.status(201).json(account);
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

  // Validate Kenyan National ID
  app.post("/api/customers/validate-national-id", (req, res) => {
    try {
      const schema = z.object({
        nationalId: z.string(),
      });

      const { nationalId } = schema.parse(req.body);
      const isValid = validateKenyanID(nationalId);

      res.json({
        nationalId,
        isValid,
        format: isValid ? "Valid Kenyan National ID format" : "Invalid format",
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: error.errors[0].message,
        });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // Generate account number preview
  app.get("/api/customers/generate-account-number", (req, res) => {
    try {
      const customerType = (req.query.customerType as string) || "individual";
      const { generateTurkanaAccountNumber } = require("../services/customer_service");
      const accountNumber = generateTurkanaAccountNumber(customerType);
      res.json({
        accountNumber,
        format: "TUR-ACC-YYYY-TYPE-XXXXXX",
        customerType,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });
}

