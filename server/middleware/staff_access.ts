import type { Request, Response, NextFunction } from "express";
import { StaffAccessControl } from "../services/staff_limiter";
import { log } from "../index";

/**
 * Middleware to enforce staff access control
 */
export function staffAccessMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Get staff info from request (assuming it's set by auth middleware)
  const staffInfo = (req as any).staff;
  const userRole = (req as any).user?.role || staffInfo?.role;
  const userId = (req as any).user?.id || staffInfo?.id;

  // Skip if not a staff route or no staff info
  if (!req.path.startsWith("/api/staff") || !userRole) {
    return next();
  }

  // Get client IP
  const clientIp =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
    req.socket.remoteAddress ||
    "unknown";

  // Initialize access control
  const allowedIPs = process.env.STAFF_ALLOWED_IPS
    ? process.env.STAFF_ALLOWED_IPS.split(",").map(ip => ip.trim())
    : [];

  const accessControl = new StaffAccessControl(allowedIPs);

  // Validate access
  accessControl
    .validateStaffAccess(clientIp, userRole, userId)
    .then((allowed) => {
      if (!allowed) {
        return res.status(403).json({
          message: "Access denied",
          reason: "Staff access restrictions",
        });
      }
      next();
    })
    .catch((error) => {
      log(`[Staff Access] Error: ${error.message}`);
      res.status(500).json({ message: "Access validation failed" });
    });
}

