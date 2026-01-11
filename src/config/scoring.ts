/**
 * Scoring configuration for extraction strategies
 * Higher scores = higher confidence
 */

import { ScoringConfig } from '../types';

export const SCORING: ScoringConfig = {
  vendor: {
    explicitLabel: 90,    // "Vendor: ABC Corp"
    businessSuffix: 90,   // "ABC Corp LLC"
    capitalization: 70,   // "ABC Company"
    isolation: 45,        // Single line at top (reduced from 65 due to false positives)
    fontSize: 0,          // Placeholder - requires font data
  },

  invoiceNumber: {
    explicitLabel: 95,    // "Invoice #: 12345"
    pattern: 70,          // Matches common invoice patterns
    position: 60,         // Top-right position heuristic
  },

  date: {
    labeled: 90,          // "Date: 01/01/2024"
    multiFormat: 85,      // Recognized date format
    context: 75,          // Near date-related keywords
  },

  total: {
    explicitLabel: 95,    // "Total: $100.00"
    position: 70,         // Bottom of document (base 40, +30 for bottom area)
    largestAmount: 75,    // Largest dollar amount (with bonuses)
    lineItems: 0,         // Placeholder - requires table detection
  },
};

/**
 * Position-based scoring bonuses
 */
export const POSITION_BONUSES = {
  total: {
    bottom30Percent: 15,  // Bottom 30% of page
    bottom50Percent: 10,  // Bottom 50% of page
    middle: 5,            // Middle of page
  },

  largestAmount: {
    hasLabel: 20,         // Has "total", "amount", etc. nearby
    bottom70Percent: 15,  // In bottom 70%
    bottom50Percent: 10,  // In bottom 50%
  },
};
