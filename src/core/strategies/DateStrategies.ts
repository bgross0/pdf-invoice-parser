/**
 * Date Extraction Strategies
 * Original: v2.html:584-680
 */

import { DocumentStructure, Candidate } from '../../types';
import { PATTERNS, SCORING } from '../../config';
import { DateNormalizer } from '../../utils';

/**
 * Extract dates by explicit labels
 */
export function dateByLabel(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines) {
    // Check if line contains date label
    const hasLabel = PATTERNS.date.labelPatterns.some((pattern) =>
      pattern.test(line.fullText)
    );

    if (hasLabel) {
      // Look for date patterns in this line - REQUIRE separators
      const dateMatch = line.fullText.match(/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/);
      if (dateMatch) {
        candidates.push({
          value: DateNormalizer.normalize(dateMatch[0]),
          score: SCORING.date.labeled,
          source: 'labeled date',
          position: line.normalizedY,
        });
      }
    }
  }

  return candidates;
}

/**
 * Extract dates by recognized formats
 */
export function dateByMultipleFormats(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines) {
    for (const format of PATTERNS.date.dateFormats) {
      const matches = [...line.fullText.matchAll(new RegExp(format.pattern, 'g'))];

      for (const match of matches) {
        candidates.push({
          value: DateNormalizer.normalize(match[0]),
          score: format.score,
          source: 'date format',
          position: line.normalizedY,
        });
      }
    }
  }

  return candidates;
}

/**
 * Extract dates by context (near date-related keywords)
 */
export function dateByContext(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (let i = 0; i < structure.lines.length; i++) {
    const line = structure.lines[i];

    // Check if line contains context keywords
    if (PATTERNS.date.contextKeywords.test(line.fullText)) {
      // Check this line and adjacent lines for dates
      for (let j = Math.max(0, i - 1); j < Math.min(i + 3, structure.lines.length); j++) {
        const checkLine = structure.lines[j];

        // Try multiple date patterns
        const datePatterns = [
          /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\b/,
          /\b(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})\b/,
          /\b((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/i,
          /\b(\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i,
        ];

        for (const pattern of datePatterns) {
          const dateMatch = checkLine.fullText.match(pattern);
          if (dateMatch) {
            candidates.push({
              value: DateNormalizer.normalize(dateMatch[0]),
              score: SCORING.date.context,
              source: 'near context keyword',
              position: checkLine.normalizedY,
            });
            break; // Only take first match per line
          }
        }
      }
    }
  }

  return candidates;
}
