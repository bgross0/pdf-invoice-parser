/**
 * Invoice Number Extraction Strategies
 * Original: v2.html:491-582
 */

import { DocumentStructure, Candidate } from '../../types';
import { PATTERNS, SCORING, THRESHOLDS } from '../../config';
import { TextCleaner } from '../../utils';

/**
 * Extract invoice number by explicit labels
 */
export function invoiceByExplicitLabel(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines) {
    for (const pattern of PATTERNS.invoiceNumber.explicitLabels) {
      const match = line.fullText.match(pattern);
      if (match) {
        let invNum = match[1].trim();

        // Clean up
        invNum = TextCleaner.removeTrailingDate(invNum);

        // Blacklist obvious false positives (common label fragments)
        const blacklist = /^(IN|NO|ID|NUM|NBR)$/i;

        if (invNum.length >= 1 && !blacklist.test(invNum)) {
          candidates.push({
            value: invNum,
            score: SCORING.invoiceNumber.explicitLabel,
            source: 'explicit label',
            position: line.normalizedY,
          });
        }
      }
    }
  }

  return candidates;
}

/**
 * Extract invoice number by common patterns
 */
export function invoiceByPattern(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  // Only look in top half of document
  for (const line of structure.lines.filter((l) => l.normalizedY < 0.5)) {
    for (const pattern of PATTERNS.invoiceNumber.numberPatterns) {
      const matches = line.fullText.match(pattern);
      if (matches) {
        candidates.push({
          value: matches[1],
          score: SCORING.invoiceNumber.pattern,
          source: 'number pattern',
          position: line.normalizedY,
        });
      }
    }
  }

  return candidates;
}

/**
 * Extract invoice number by position (top-right of page)
 */
export function invoiceByPosition(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  // Look for numbers in typical invoice number positions (top right)
  for (const line of structure.lines.filter((l) => l.normalizedY < 0.3)) {
    for (const block of line.blocks) {
      // Check if block is on right side of page
      if (block.x > THRESHOLDS.positioning.rightSideX) {
        const match = block.text.match(/\b([A-Z0-9]{3,}[-\/]?[A-Z0-9]+)\b/);
        if (match) {
          candidates.push({
            value: match[1],
            score: SCORING.invoiceNumber.position,
            source: 'position (top-right)',
            position: line.normalizedY,
          });
        }
      }
    }
  }

  return candidates;
}
