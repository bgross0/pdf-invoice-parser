/**
 * Vendor Extraction Strategies
 * Original: v2.html:374-489
 */

import { DocumentStructure, Candidate } from '../../types';
import { PATTERNS, SCORING, VENDOR_CONSTRAINTS } from '../../config';
import { TextCleaner } from '../../utils';

/**
 * Extract vendor by explicit labels like "Vendor:", "From:", etc.
 */
export function vendorByExplicitLabel(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines) {
    for (const pattern of PATTERNS.vendor.explicitLabels) {
      const match = line.fullText.match(pattern);
      if (match) {
        let vendor = match[1].trim();

        // Clean up vendor name
        vendor = TextCleaner.removeTrailingElements(vendor);

        if (vendor.length > VENDOR_CONSTRAINTS.minLength && vendor.length < VENDOR_CONSTRAINTS.maxLength) {
          candidates.push({
            value: vendor,
            score: SCORING.vendor.explicitLabel,
            source: 'explicit vendor label',
            position: line.normalizedY,
          });
        }
      }
    }
  }

  return candidates;
}

/**
 * Extract vendor by business suffixes (LLC, Inc, Corp, etc.)
 */
export function vendorByBusinessSuffix(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines.filter((l) => l.isTop)) {
    for (const block of line.blocks) {
      const text = block.text.trim();
      if (
        PATTERNS.vendor.businessSuffixes.test(text) &&
        text.length < VENDOR_CONSTRAINTS.maxLength
      ) {
        candidates.push({
          value: text,
          score: SCORING.vendor.businessSuffix,
          source: 'business suffix',
          position: line.normalizedY,
        });
      }
    }
  }

  return candidates;
}

/**
 * Extract vendor by capitalization pattern (Title Case names)
 */
export function vendorByCapitalization(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  // Common header words to skip
  const commonHeaders = /^(INVOICE|RECEIPT|BILL|STATEMENT|TAX|DATE|PAGE|PAYMENT)$/i;

  for (const line of structure.lines.filter((l) => l.isTop)) {
    for (const block of line.blocks) {
      const text = block.text.trim();
      if (
        PATTERNS.vendor.capitalization.test(text) &&
        text.length > 5 &&
        text.length < 60 &&
        !commonHeaders.test(text)
      ) {
        candidates.push({
          value: text,
          score: SCORING.vendor.capitalization,
          source: 'capitalization pattern',
          position: line.normalizedY,
        });
      }
    }
  }

  return candidates;
}

/**
 * Extract vendor by isolation (single line at top of page)
 */
export function vendorByIsolation(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  // Look for text that appears alone on a line at the top
  for (const line of structure.lines.filter((l) => l.isTop && l.blocks.length === 1)) {
    const text = line.blocks[0].text.trim();

    // Skip if matches exclude patterns
    const shouldExclude = PATTERNS.vendor.excludePatterns.some((pattern) =>
      pattern.test(text)
    );

    if (shouldExclude) {
      continue;
    }

    if (text.length > 5 && text.length < 60 && /[A-Z]/.test(text)) {
      candidates.push({
        value: text,
        score: SCORING.vendor.isolation,
        source: 'isolated line',
        position: line.normalizedY,
      });
    }
  }

  return candidates;
}

/**
 * Extract vendor by font size (placeholder - requires font data)
 */
export function vendorByFontSize(_structure: DocumentStructure): Candidate[] {
  // Placeholder - would need font size data from PDF
  // PDF.js doesn't easily expose font metrics
  return [];
}
