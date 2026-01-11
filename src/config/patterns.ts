/**
 * Pattern configurations for field extraction
 * All regex patterns extracted from v2.html for maintainability
 */

import { PatternConfig } from '../types';

export const PATTERNS: PatternConfig = {
  vendor: {
    explicitLabels: [
      /(?:Vendor|Supplier|Company|Business|Seller|Provider|Merchant|From\s*\(Vendor\)|Sold\s*By|Service\s*Provider)\s*:?\s*(.+)/i,
      /(?:Bill\s*From|Billed\s*By|Invoice\s*From)\s*:?\s*(.+)/i,
      /(?:Prepared\s*By|Issued\s*By)\s*:?\s*(.+)/i,
    ],

    businessSuffixes: /\b(Inc\.?|LLC|Ltd\.?|Corp\.?|Corporation|Company|Co\.?|Services|Solutions|Group|Partners|Associates|Insurance|Agency|Automotive|Auto|Motors|Garage|Shop|Center|Clinic|Medical|Health|GmbH|AG|S\.?A\.?|S\.?L\.?|B\.?V\.?|N\.?V\.?|Pty\.?|AB|AS|ApS|Kft\.?|S\.?p\.?A\.?|S\.?r\.?l\.?)\b/i,

    capitalization: /^[A-Z][a-zA-Z]+(\s+(&|and|AND)\s+)?[A-Z][a-zA-Z]+/,

    excludePatterns: [
      /^(Invoice|Order|Receipt|Transaction|Reference|Claim|Payment|Check)\s*(Number|No\.?|#|ID)?:/i,
      /^(Date|Amount|Total|Subtotal|Tax|Due|Paid|Balance):/i,
      /^(From|To|Bill|Ship|Customer|Client|Patient|Account)\s*(To|From|ID|Number)?:/i,
      /^(Page|Email|Phone|Tel|Fax|Website|Address):/i,
      /^\d+$/,  // Just numbers
      /^[A-Z0-9]{6,}$/,  // Just codes (likely invoice numbers)
      /^(INVOICE|RECEIPT|BILL|STATEMENT|PURCHASE ORDER|CREDIT|DEBIT)$/i,
      /days.*to\s*pay/i,  // Payment instructions like "days. To pay via"
      /to\s*pay\s*(via|with|by)/i,  // "To pay via", "To pay with"
    ],
  },

  invoiceNumber: {
    explicitLabels: [
      /Invoice\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Invoice\s*Number\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Invoice\s*No\.?\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Inv\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Order\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Order\s*Number\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Receipt\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Receipt\s*Number\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Transaction\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Trans\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Reference\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Ref\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Claim\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Payment\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
      /Check\s*#\s*:?\s*([A-Z0-9][-A-Z0-9\/]*)/i,
    ],

    numberPatterns: [
      /\b([A-Z]{2,3}-\d{3,})\b/,  // XX-12345
      /\b(\d{2}-\d{3,})\b/,       // 25-014
      /\b([A-Z]\d{4,})\b/,        // A12345
      /\b(\d{6,})\b/,             // 123456
      /\b([A-Z0-9]{2,}-[A-Z0-9]{2,})\b/, // XX-YY
      /\b(\d{4,}[A-Z]{1,3})\b/,   // 1234ABC
    ],
  },

  date: {
    labelPatterns: [
      /\b(DATE|DATED|Invoice Date|Bill Date|Payment Date|Service Date|Date of Service|DOS|Effective Date|Issue Date|Issued|Check Date|Process Date|Processed On|Transaction Date|Created|Completed)\b/i,
    ],

    dateFormats: [
      // US format: MM/DD/YYYY or MM-DD-YYYY
      { pattern: /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/, score: 80 },

      // ISO format: YYYY-MM-DD
      { pattern: /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/, score: 85 },

      // Written format: Jan 1, 2024
      { pattern: /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b/i, score: 85 },

      // Full month: January 1, 2024
      { pattern: /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})\b/i, score: 85 },

      // Month DD YYYY (no comma)
      { pattern: /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\s+(\d{4})\b/i, score: 85 },

      // DD Month YYYY (with spaces)
      { pattern: /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/i, score: 85 },

      // DD-Month-YYYY (with dashes) like "23-July-2025"
      { pattern: /\b(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)-(\d{4})\b/i, score: 85 },

      // MM.DD.YYYY format
      { pattern: /\b(\d{1,2})\.(\d{1,2})\.(\d{2,4})\b/, score: 80 },
    ],

    contextKeywords: /\b(issued|created|prepared|due|payment|invoice|bill|service|effective|check|process|claim|date)\b/i,
  },

  total: {
    explicitLabels: [
      /\b(?:TOTAL|Total|GRAND\s*TOTAL|AMOUNT\s*DUE|BALANCE\s*DUE)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\$\s*([\d,]+\.?\d{0,2})\s*(?:TOTAL|Total)/i,
      /\b(?:PAYMENT|Payment|AMOUNT\s*PAID|PAID)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:Subtotal|Sub\s*Total)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:Amount|AMOUNT)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:Sale|SALE)\s*(?:Total|TOTAL)?\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:You\s*Pay|Please\s*Pay|Pay\s*This\s*Amount)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:Balance|BALANCE)\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
      /\b(?:Net|NET)\s*(?:Amount|AMOUNT)?\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
    ],

    currencyPatterns: [
      /\$\s*([\d,]+\.?\d{0,2})/g,
      /USD\s*([\d,]+\.?\d{0,2})/gi,
      /([\d,]+\.?\d{0,2})\s*(?:USD|dollars?)/gi,
    ],
  },
};
