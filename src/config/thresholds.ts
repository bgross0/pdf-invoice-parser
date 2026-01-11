/**
 * Threshold configurations for extraction heuristics
 * All magic numbers from v2.html extracted here for maintainability
 */

import { ThresholdConfig } from '../types';

export const THRESHOLDS: ThresholdConfig = {
  lineGrouping: {
    /**
     * Y-axis tolerance for grouping text items on the same line
     * Original: Math.round(item.y / 5) * 5 in v2.html:229
     */
    yTolerance: 5,

    /**
     * Horizontal gap threshold for splitting text blocks
     * Original: gap > 20 in v2.html:252
     */
    xGapThreshold: 20,
  },

  positioning: {
    /**
     * Normalized Y threshold for "top" area of page
     * Original: normalizedY < 0.3 in v2.html:291
     */
    topThreshold: 0.3,

    /**
     * Normalized Y threshold for "bottom" area of page
     * Original: normalizedY > 0.7 in v2.html:292
     */
    bottomThreshold: 0.7,

    /**
     * X coordinate threshold for "right side" of page
     * Original: block.x > 300 in v2.html:568
     * Note: This is brittle and should be replaced with percentage-based calculation
     */
    rightSideX: 300,
  },

  validation: {
    /**
     * Minimum length for vendor name
     * Original: vendor.length < 3 in v2.html:850
     */
    minVendorLength: 3,

    /**
     * Minimum length for invoice number
     * Original: invoiceNumber.length < 2 in v2.html:830
     */
    minInvoiceLength: 2,

    /**
     * Maximum reasonable total amount (sanity check)
     * Original: total > 1000000 in v2.html:843
     */
    maxTotalAmount: 1000000,

    /**
     * Minimum reasonable year for invoice dates
     * Original: dateObj < new Date('2000-01-01') in v2.html:823
     */
    minDateYear: 2000,
  },
};

/**
 * Constants for vendor name validation
 */
export const VENDOR_CONSTRAINTS = {
  minLength: 2,
  maxLength: 100,
};

/**
 * Constants for invoice number validation
 */
export const INVOICE_CONSTRAINTS = {
  minLength: 1,  // Allow single-char invoice numbers
  maxLength: 50,
};

/**
 * Constants for date normalization
 */
export const DATE_CONSTRAINTS = {
  /**
   * Year threshold for 2-digit year conversion
   * Years < 50 → 20XX, years >= 50 → 19XX
   * Original: y < 50 ? '20' + year : '19' + year in v2.html:886
   *
   * WARNING: This will break in 2050! Consider using a sliding window
   * based on current year instead of hardcoded threshold.
   */
  twoDigitYearThreshold: 50,
};
