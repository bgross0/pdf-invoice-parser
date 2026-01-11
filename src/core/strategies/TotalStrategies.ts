/**
 * Total Amount Extraction Strategies
 * Original: v2.html:682-811
 */

import { DocumentStructure, Candidate } from '../../types';
import { PATTERNS, SCORING, POSITION_BONUSES } from '../../config';

/**
 * Extract total by explicit labels
 */
export function totalByExplicitLabel(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  // Look in entire document, not just bottom half
  for (const line of structure.lines) {
    for (const pattern of PATTERNS.total.explicitLabels) {
      const match = line.fullText.match(pattern);
      if (match) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        if (amount > 0) {
          // Give higher score to amounts in bottom half
          const positionBonus =
            line.normalizedY > 0.5 ? POSITION_BONUSES.total.bottom50Percent : 0;

          candidates.push({
            value: amount,
            score: SCORING.total.explicitLabel + positionBonus,
            source: 'explicit total label',
            position: line.normalizedY,
          });
        }
      }
    }
  }

  return candidates;
}

/**
 * Extract total by position (amounts in bottom of document)
 */
export function totalByPosition(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];

  for (const line of structure.lines) {
    for (const pattern of PATTERNS.total.currencyPatterns) {
      const matches = [...line.fullText.matchAll(pattern)];

      for (const match of matches) {
        const amount = parseFloat((match[1] || match[0]).replace(/[,$]/g, ''));
        if (amount > 0) {
          // Base score depends on position
          let score = 40;
          if (line.normalizedY > 0.7) {
            score = SCORING.total.position;
          } else if (line.normalizedY > 0.5) {
            score = 60;
          } else if (line.normalizedY > 0.3) {
            score = 50;
          }

          candidates.push({
            value: amount,
            score,
            source: `position (Y: ${line.normalizedY.toFixed(2)})`,
            position: line.normalizedY,
          });
        }
      }
    }
  }

  return candidates;
}

/**
 * Extract total by finding largest amount
 */
export function totalByLargestAmount(structure: DocumentStructure): Candidate[] {
  const candidates: Candidate[] = [];
  const amounts: Array<{
    amount: number;
    position: number;
    text: string;
    hasLabel: boolean;
  }> = [];

  // Collect all amounts in document
  for (const line of structure.lines) {
    for (const pattern of PATTERNS.total.currencyPatterns) {
      const matches = [...line.fullText.matchAll(pattern)];

      for (const match of matches) {
        const amount = parseFloat((match[1] || match[0]).replace(/[,$]/g, ''));
        if (amount > 0) {
          amounts.push({
            amount,
            position: line.normalizedY,
            text: line.fullText,
            hasLabel: /total|amount|balance|due|pay/i.test(line.fullText),
          });
        }
      }
    }
  }

  // Sort by amount (largest first)
  amounts.sort((a, b) => b.amount - a.amount);

  // Consider top 3 largest amounts
  for (let i = 0; i < Math.min(3, amounts.length); i++) {
    const candidate = amounts[i];
    let score = 55 - i * 10; // Base score decreases for smaller amounts

    // Bonus for position
    if (candidate.position > 0.7) {
      score += POSITION_BONUSES.largestAmount.bottom70Percent;
    } else if (candidate.position > 0.5) {
      score += POSITION_BONUSES.largestAmount.bottom50Percent;
    }

    // Bonus for having a label
    if (candidate.hasLabel) {
      score += POSITION_BONUSES.largestAmount.hasLabel;
    }

    candidates.push({
      value: candidate.amount,
      score,
      source: `largest amount #${i + 1}`,
      position: candidate.position,
    });
  }

  return candidates;
}

/**
 * Extract total by summing line items (placeholder - requires table detection)
 */
export function totalByLineItems(_structure: DocumentStructure): Candidate[] {
  // Placeholder - would need table detection and line item parsing
  return [];
}
