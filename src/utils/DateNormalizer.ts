/**
 * Date normalization utilities
 * Handles various date formats and 2-digit year conversion
 */

import { DATE_CONSTRAINTS } from '../config/thresholds';

export class DateNormalizer {
  /**
   * Normalize date string - primarily handles 2-digit year conversion
   * Original: v2.html:882-888
   *
   * WARNING: This will break in 2050 due to hardcoded threshold.
   * Consider implementing a sliding window based on current year.
   */
  static normalize(dateStr: string): string {
    return dateStr.replace(
      /(\d{1,2}[\/\-]\d{1,2}[\/\-])(\d{2})$/,
      (_match, prefix, year) => {
        const y = parseInt(year, 10);
        const century =
          y < DATE_CONSTRAINTS.twoDigitYearThreshold ? '20' : '19';
        return prefix + century + year;
      }
    );
  }

  /**
   * Parse date string to Date object
   * Handles multiple formats
   */
  static parse(dateStr: string): Date | null {
    try {
      const normalized = this.normalize(dateStr);
      const date = new Date(normalized);

      // Validate date is reasonable
      if (isNaN(date.getTime())) {
        return null;
      }

      return date;
    } catch {
      return null;
    }
  }

  /**
   * Check if date is valid for invoice purposes
   */
  static isValidInvoiceDate(date: Date, minYear: number = DATE_CONSTRAINTS.twoDigitYearThreshold * 100): boolean {
    // Not in future
    if (date > new Date()) {
      return false;
    }

    // Not too old (default: not before 2000)
    const minDate = new Date(minYear, 0, 1);
    if (date < minDate) {
      return false;
    }

    return true;
  }
}
