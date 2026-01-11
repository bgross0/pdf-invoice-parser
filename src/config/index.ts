/**
 * Central configuration export
 */

import { ParserConfig } from '../types';
import { PATTERNS } from './patterns';
import { SCORING } from './scoring';
import { THRESHOLDS } from './thresholds';

/**
 * Default parser configuration
 * Can be overridden when creating parser instance
 */
export const DEFAULT_CONFIG: ParserConfig = {
  patterns: PATTERNS,
  scoring: SCORING,
  thresholds: THRESHOLDS,
};

export { PATTERNS, SCORING, THRESHOLDS };
export * from './scoring';  // Export position bonuses
export * from './thresholds';  // Export constraint constants
