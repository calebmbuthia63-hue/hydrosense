import { db } from "../db";
import { staff, accessLogs } from "@shared/schema";
import { eq, and, count, desc } from "drizzle-orm";
import { log } from "../index";

/**
 * Staff Limiter Service
 * Enforces maximum 2-3 staff members per role
 */
export class StaffLimiter {
  private static readonly ROLE_LIMITS: Record<string, number> = {
    admin: 1,           // Only 1 super admin
    supervisor: 2,      // Maximum 2 supervisors
    billing_officer: 3, // Maximum 3 billing officers
    field_manager: 2,   // Maximum 2 field managers
    customer_service: 3 // Maximum 3 customer service
  };

  /**
   * Check if new staff can be added for a role
   */
  async canAddStaff(role: string): Promise<{
    can_add: boolean;
    current_count: number;
    limit: number;
    available_slots: number;
  }> {
    const limit = StaffLimiter.ROLE_LIMITS[role] || 0;
    
    const result = await db
      .select({ count: count() })
      .from(staff)
      .where(and(
        eq(staff.role, role),
        eq(staff.isActive, true)
      ));

    const currentCount = result[0]?.count || 0;

    return {
      can_add: currentCount < limit,
      current_count: currentCount,
      limit,
      available_slots: Math.max(0, limit - currentCount),
    };
  }

  /**
   * Enforce staff limits when creating/updating users
   */
  async enforceStaffLimit(role: string, staffData: {
    enable2FA?: boolean;
    phone?: string;
  }): Promise<{
    status: string;
    slot_number: number;
    requires_approval: boolean;
  }> {
    const check = await this.canAddStaff(role);

    if (!check.can_add) {
      throw new Error(
        `Cannot add more ${role}s. ` +
        `Current: ${check.current_count}, Limit: ${check.limit}`
      );
    }

    // Additional security: Two-factor authentication required for staff
    if (role in ['admin', 'supervisor', 'billing_officer']) {
      if (!staffData.enable2FA) {
        throw new Error(`2FA must be enabled for ${role} role`);
      }

      if (!staffData.phone) {
        throw new Error(`Phone number required for ${role} role`);
      }
    }

    return {
      status: 'allowed',
      slot_number: check.current_count + 1,
      requires_approval: role === 'admin' || role === 'supervisor',
    };
  }

  /**
   * Get access logs for staff monitoring
   */
  async getStaffAccessLogs(days: number = 30): Promise<{
    total_accesses: number;
    unique_staff: number;
    logs: any[];
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const logs = await db
      .select()
      .from(accessLogs)
      .where(
        and(
          // Filter by roles that have limits
          // Note: This would need a proper IN clause for role filtering
          // For now, we'll get all access logs
        )
      )
      .orderBy(desc(accessLogs.timestamp))
      .limit(100);

    const uniqueStaffIds = new Set(logs.map(log => log.staffId).filter(Boolean));

    return {
      total_accesses: logs.length,
      unique_staff: uniqueStaffIds.size,
      logs: logs.slice(0, 100),
    };
  }

  /**
   * Get role limits
   */
  static getRoleLimits(): Record<string, number> {
    return { ...StaffLimiter.ROLE_LIMITS };
  }
}

/**
 * Staff Access Control
 * Control staff access based on IP, time, and location
 */
export class StaffAccessControl {
  private static readonly WORKING_HOURS = {
    start: '08:00',
    end: '17:00',
    days: [1, 2, 3, 4, 5], // Monday to Friday (0 = Sunday)
  };

  private attempts: Map<string, number[]> = new Map();
  private allowedIPs: string[] = [];

  constructor(allowedIPs?: string[]) {
    if (allowedIPs) {
      this.allowedIPs = allowedIPs;
    }
  }

  /**
   * Validate if staff can access system
   */
  async validateStaffAccess(
    clientIp: string,
    userRole: string,
    userId: number
  ): Promise<boolean> {
    // Check IP restriction (if configured)
    if (this.allowedIPs.length > 0 && !this.allowedIPs.includes(clientIp)) {
      log(`[Staff Access] Access denied from IP: ${clientIp}`);
      await this.logAccessAttempt(userId, 'access_denied', clientIp, userRole);
      return false;
    }

    // Check working hours (only for regular staff, not admins)
    if (userRole !== 'admin') {
      if (!this.isWithinWorkingHours()) {
        log(`[Staff Access] Access outside working hours: ${userRole}`);
        await this.logAccessAttempt(userId, 'outside_hours', clientIp, userRole);
        // Still allow but log
      }
    }

    // Rate limiting per user
    if (!this.checkRateLimit(userId.toString())) {
      log(`[Staff Access] Rate limit exceeded: ${userRole}`);
      await this.logAccessAttempt(userId, 'rate_limit_exceeded', clientIp, userRole);
      return false;
    }

    return true;
  }

  /**
   * Check if current time is within working hours
   */
  private isWithinWorkingHours(): boolean {
    const now = new Date();
    const dayOfWeek = now.getDay();

    // Check day of week
    if (!StaffAccessControl.WORKING_HOURS.days.includes(dayOfWeek)) {
      return false;
    }

    // Check time
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM
    return (
      currentTime >= StaffAccessControl.WORKING_HOURS.start &&
      currentTime <= StaffAccessControl.WORKING_HOURS.end
    );
  }

  /**
   * Simple rate limiting
   */
  private checkRateLimit(userId: string): boolean {
    const currentTime = Date.now();
    const oneHour = 3600000;

    if (!this.attempts.has(userId)) {
      this.attempts.set(userId, []);
    }

    const userAttempts = this.attempts.get(userId)!;
    
    // Remove attempts older than 1 hour
    const recentAttempts = userAttempts.filter(
      time => currentTime - time < oneHour
    );

    // Allow max 100 requests per hour for staff
    if (recentAttempts.length >= 100) {
      return false;
    }

    recentAttempts.push(currentTime);
    this.attempts.set(userId, recentAttempts);
    return true;
  }

  /**
   * Log access attempt
   */
  private async logAccessAttempt(
    staffId: number,
    action: string,
    ipAddress: string,
    userRole: string
  ): Promise<void> {
    try {
      await db.insert(accessLogs).values({
        staffId,
        userRole,
        action,
        ipAddress,
        timestamp: new Date(),
      });
    } catch (error) {
      log(`[Staff Access] Failed to log access attempt: ${error}`);
    }
  }

  /**
   * Set allowed IPs
   */
  setAllowedIPs(ips: string[]): void {
    this.allowedIPs = ips;
  }
}

export const staffLimiter = new StaffLimiter();

