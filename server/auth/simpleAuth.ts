import type { Express, Request, Response, NextFunction, RequestHandler } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { log } from "../index";

/**
 * Simple password-based authentication with preset role passwords
 */
export interface User {
  id: string;
  role: string;
  email: string;
  firstName: string;
  lastName: string;
}

// Preset role passwords (in production, these should be hashed and stored in database)
const ROLE_PASSWORDS: Record<string, string> = {
  admin: "admin123",
  supervisor: "supervisor123",
  billing_officer: "billing123",
  field_manager: "field123",
  customer_service: "service123",
};

// Default users for each role
const DEFAULT_USERS: Record<string, Omit<User, "id">> = {
  admin: {
    role: "admin",
    email: "admin@countywater.co.ke",
    firstName: "Admin",
    lastName: "User",
  },
  supervisor: {
    role: "supervisor",
    email: "supervisor@countywater.co.ke",
    firstName: "Supervisor",
    lastName: "User",
  },
  billing_officer: {
    role: "billing_officer",
    email: "billing@countywater.co.ke",
    firstName: "Billing",
    lastName: "Officer",
  },
  field_manager: {
    role: "field_manager",
    email: "field@countywater.co.ke",
    firstName: "Field",
    lastName: "Manager",
  },
  customer_service: {
    role: "customer_service",
    email: "service@countywater.co.ke",
    firstName: "Customer",
    lastName: "Service",
  },
};

/**
 * Setup session middleware
 */
export function getSession(): RequestHandler {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true,
    ttl: sessionTtl,
    tableName: "sessions",
  });

  return session({
    secret: process.env.SESSION_SECRET || "change-this-secret-key",
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
      sameSite: "lax",
    },
  });
}

/**
 * Setup authentication middleware
 */
export function setupAuth(app: Express): void {
  app.set("trust proxy", 1);
  app.use(getSession());
}

/**
 * Login endpoint
 */
export function handleLogin(req: Request, res: Response): void {
  try {
    const { role, password } = req.body;

    if (!role || !password) {
      return res.status(400).json({ message: "Role and password are required" });
    }

    // Check if role exists
    if (!ROLE_PASSWORDS[role]) {
      return res.status(401).json({ message: "Invalid role" });
    }

    // Check password
    if (password !== ROLE_PASSWORDS[role]) {
      return res.status(401).json({ message: "Invalid password" });
    }

    // Create user session
    const user: User = {
      id: `${role}_${Date.now()}`,
      ...DEFAULT_USERS[role],
    };

    (req.session as any).user = user;

    log(`[Auth] User logged in: ${user.role} (${user.email})`);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error: any) {
    log(`[Auth] Login error: ${error.message}`);
    res.status(500).json({ message: "Login failed" });
  }
}

/**
 * Logout endpoint
 */
export function handleLogout(req: Request, res: Response): void {
  req.session.destroy((err) => {
    if (err) {
      log(`[Auth] Logout error: ${err.message}`);
      return res.status(500).json({ message: "Logout failed" });
    }
    res.json({ message: "Logged out successfully" });
  });
}

/**
 * Get current user endpoint
 */
export function getCurrentUser(req: Request, res: Response): void {
  const user = (req.session as any)?.user;
  if (!user) {
    return res.json(null);
  }
  res.json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  });
}

/**
 * Authentication middleware
 */
export function isAuthenticated(req: Request, res: Response, next: NextFunction): void {
  const user = (req.session as any)?.user;
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  (req as any).user = user;
  next();
}

/**
 * Optional authentication middleware (allows unauthenticated access)
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const user = (req.session as any)?.user;
  if (user) {
    (req as any).user = user;
  }
  next();
}

