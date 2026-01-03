/**
 * Time service for Turkana County (Kenya, GMT+3)
 * Provides timezone-aware date/time utilities
 */

export class TurkanaTimeService {
  private static readonly TURKANA_TIMEZONE = 'Africa/Nairobi'; // Kenya uses EAT (GMT+3)
  private static readonly TIMEZONE_OFFSET = 3; // GMT+3

  /**
   * Get current datetime in Turkana timezone
   */
  static getCurrentDateTime(): Date {
    const now = new Date();
    // Convert to EAT (GMT+3)
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const eat = new Date(utc + (3600000 * this.TIMEZONE_OFFSET));
    return eat;
  }

  /**
   * Format datetime for Turkana display
   */
  static formatDateTime(dt: Date, formatType: 'full' | 'date' | 'time' | 'timestamp' | 'short' = 'full'): string {
    const formats: Record<string, Intl.DateTimeFormatOptions> = {
      full: {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZone: this.TURKANA_TIMEZONE,
      },
      date: {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: this.TURKANA_TIMEZONE,
      },
      time: {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: this.TURKANA_TIMEZONE,
      },
      timestamp: {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: this.TURKANA_TIMEZONE,
      },
      short: {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: this.TURKANA_TIMEZONE,
      },
    };

    const options = formats[formatType] || formats.full;
    return dt.toLocaleString('en-KE', options);
  }

  /**
   * Get current fiscal period for billing
   * Turkana County uses July-June fiscal year
   */
  static getFiscalPeriod(): {
    fiscal_year: string;
    quarter: string;
    month: string;
    period: string;
  } {
    const now = this.getCurrentDateTime();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12

    // Fiscal year starts in July (month 7)
    const fiscalYear = currentMonth >= 7 ? currentYear : currentYear - 1;
    const fiscalYearEnd = fiscalYear + 1;

    // Calculate quarter (Q1: Jul-Sep, Q2: Oct-Dec, Q3: Jan-Mar, Q4: Apr-Jun)
    let quarter: number;
    if (currentMonth >= 7 && currentMonth <= 9) {
      quarter = 1;
    } else if (currentMonth >= 10 && currentMonth <= 12) {
      quarter = 2;
    } else if (currentMonth >= 1 && currentMonth <= 3) {
      quarter = 3;
    } else {
      quarter = 4;
    }

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return {
      fiscal_year: `${fiscalYear}/${fiscalYearEnd}`,
      quarter: `Q${quarter}`,
      month: monthNames[currentMonth - 1],
      period: `${currentYear}-${String(currentMonth).padStart(2, '0')}`,
    };
  }

  /**
   * Convert UTC date to Turkana timezone
   */
  static toTurkanaTime(utcDate: Date): Date {
    const utc = utcDate.getTime() + (utcDate.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * this.TIMEZONE_OFFSET));
  }

  /**
   * Get timezone string
   */
  static getTimezone(): string {
    return 'EAT (GMT+3)';
  }

  /**
   * Format date for API responses
   */
  static formatForAPI(date: Date): string {
    return this.formatDateTime(date, 'timestamp');
  }
}

/**
 * Middleware to add timestamp header to all responses
 */
import type { Request, Response, NextFunction } from 'express';

export function addTimestampHeader(req: Request, res: Response, next: NextFunction) {
  const originalSend = res.send;
  
  res.send = function (body) {
    const timestamp = TurkanaTimeService.formatForAPI(TurkanaTimeService.getCurrentDateTime());
    res.setHeader('X-Server-Time', timestamp);
    res.setHeader('X-Timezone', TurkanaTimeService.getTimezone());
    return originalSend.call(this, body);
  };
  
  next();
}

