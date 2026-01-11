/**
 * Field Extraction with Multi-Strategy Approach
 * Runs multiple strategies per field and selects best candidate
 * Original: v2.html:299-372
 */

import {
  DocumentStructure,
  ParseResult,
  StrategyMap,
  Candidate,
  FieldType,
} from '../../types';
import { TextCleaner } from '../../utils';

export class FieldExtractor {
  private strategies: StrategyMap;

  constructor(strategies: StrategyMap) {
    this.strategies = strategies;
  }

  /**
   * Extract all fields using multi-strategy approach
   */
  extract(structure: DocumentStructure): Omit<ParseResult, 'validation'> {
    const results: Omit<ParseResult, 'validation'> = {
      vendor: null,
      invoiceNumber: null,
      date: null,
      total: null,
      confidence: {},
      candidates: {},
      debug: [],
    };

    // Extract each field using multiple strategies
    for (const [fieldName, strategies] of Object.entries(this.strategies)) {
      const field = fieldName as FieldType;
      const candidates = this.runStrategies(field, strategies, structure, results.debug);

      // Sort candidates by score (highest first)
      candidates.sort((a, b) => b.score - a.score);
      results.candidates[field] = candidates;

      // Select best candidate
      if (candidates.length > 0 && candidates[0].score > 0) {
        results[field] = candidates[0].value as never; // Type assertion needed due to union type
        // Cap confidence at 1.0 (100%)
        results.confidence[field] = Math.min(candidates[0].score / 100, 1.0);
        results.debug.push(
          `${field}: Selected "${candidates[0].value}" (${candidates[0].score}% - ${candidates[0].source})`
        );
      }
    }

    // Post-processing cleanup and validation
    this.postProcess(results);

    return results;
  }

  /**
   * Run all strategies for a field
   */
  private runStrategies(
    field: FieldType,
    strategies: typeof this.strategies[FieldType],
    structure: DocumentStructure,
    debug: string[]
  ): Candidate[] {
    const candidates: Candidate[] = [];

    for (const strategy of strategies) {
      try {
        const stratCandidates = strategy(structure);
        candidates.push(...stratCandidates);
      } catch (error) {
        debug.push(
          `Error in ${strategy.name || 'unknown strategy'} for ${field}: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`
        );
      }
    }

    return candidates;
  }

  /**
   * Post-processing validation and cleanup
   * Original: v2.html:335-369
   */
  private postProcess(results: Omit<ParseResult, 'validation'>): void {
    // Clean vendor name
    if (results.vendor) {
      results.vendor = TextCleaner.cleanVendorName(results.vendor);
    }

    // Rule 1: Vendor shouldn't equal invoice number
    if (
      results.vendor &&
      results.invoiceNumber &&
      results.vendor === results.invoiceNumber
    ) {
      const altVendor = this.findAlternateCandidate(
        results.candidates.vendor,
        (c) => c.value !== results.invoiceNumber
      );

      if (altVendor) {
        results.vendor = altVendor.value as string;
        results.confidence.vendor = altVendor.score / 100;
        results.debug.push(
          `Post-process: Vendor was same as invoice number, using alternate: ${altVendor.value}`
        );
      } else {
        results.vendor = null;
        results.confidence.vendor = 0;
        results.debug.push(
          'Post-process: Vendor was same as invoice number, no alternate found'
        );
      }
    }

    // Rule 2: Check if vendor contains obvious non-vendor patterns
    const badVendorPatterns = [
      /days.*to\s*pay/i,  // Payment instructions
      /to\s*pay\s*(via|with|by)/i,  // "To pay via"
      /^(USA|UK|EU|Canada)\s*-\s*/i,  // Country prefixes like "USA - Minnesota"
    ];

    const isBadVendor = results.vendor && (
      TextCleaner.isFieldLabel(results.vendor) ||
      badVendorPatterns.some(p => p.test(results.vendor!))
    );

    if (isBadVendor) {
      const altVendor = this.findAlternateCandidate(
        results.candidates.vendor,
        (c) => !TextCleaner.isFieldLabel(c.value as string) &&
               !badVendorPatterns.some(p => p.test(c.value as string))
      );

      if (altVendor) {
        results.vendor = altVendor.value as string;
        results.confidence.vendor = Math.min(altVendor.score / 100, 1.0);
        results.debug.push(
          `Post-process: Vendor matched bad pattern, using alternate: ${altVendor.value}`
        );
      } else {
        results.vendor = null;
        results.confidence.vendor = 0;
        results.debug.push(
          'Post-process: Vendor matched bad pattern, no alternate found'
        );
      }
    }
  }

  /**
   * Find alternate candidate that matches predicate
   */
  private findAlternateCandidate(
    candidates: Candidate[] | undefined,
    predicate: (c: Candidate) => boolean
  ): Candidate | undefined {
    if (!candidates) {
      return undefined;
    }

    return candidates.find(predicate);
  }
}
