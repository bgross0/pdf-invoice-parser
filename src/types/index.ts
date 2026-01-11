/**
 * Core type definitions for the PDF Invoice Parser
 */

// ============================================================================
// Document Structure Types
// ============================================================================

/**
 * A single text item extracted from PDF with positioning information
 */
export interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A text block formed by grouping nearby text items
 */
export interface TextBlock {
  text: string;
  x: number;
  y: number;
  items: TextItem[];
}

/**
 * A line of text containing one or more blocks
 */
export interface TextLine {
  y: number;
  blocks: TextBlock[];
  fullText: string;
  normalizedY: number;
  isTop: boolean;
  isBottom: boolean;
}

/**
 * A page from the PDF with extracted text items
 */
export interface PDFPage {
  num: number;
  width: number;
  height: number;
  items: TextItem[];
}

/**
 * The analyzed structure of a document
 */
export interface DocumentStructure {
  lines: TextLine[];
  debug: string[];
}

// ============================================================================
// Extraction Types
// ============================================================================

/**
 * Field types that can be extracted
 */
export type FieldType = 'vendor' | 'invoiceNumber' | 'date' | 'total';

/**
 * A candidate value for a field with scoring information
 */
export interface Candidate {
  value: string | number;
  score: number;
  source: string;
  position: number;
}

/**
 * Strategy function that extracts candidates for a field
 */
export type ExtractionStrategy = (structure: DocumentStructure) => Candidate[];

/**
 * Map of field types to their extraction strategies
 */
export type StrategyMap = Record<FieldType, ExtractionStrategy[]>;

/**
 * Confidence scores for extracted fields (0-1)
 */
export type ConfidenceScores = Partial<Record<FieldType, number>>;

/**
 * Candidate lists for each field
 */
export type CandidateLists = Partial<Record<FieldType, Candidate[]>>;

// ============================================================================
// Validation Types
// ============================================================================

/**
 * A validation issue found in extracted data
 */
export interface ValidationIssue {
  field: FieldType;
  issue: string;
  severity?: 'warning' | 'error';
}

// ============================================================================
// Result Types
// ============================================================================

/**
 * Complete extraction result from parsing a PDF
 */
export interface ParseResult {
  vendor: string | null;
  invoiceNumber: string | null;
  date: string | null;
  total: number | null;
  confidence: ConfidenceScores;
  candidates: CandidateLists;
  validation: ValidationIssue[];
  debug: string[];
}

// ============================================================================
// Configuration Types
// ============================================================================

/**
 * Pattern configuration for field extraction
 */
export interface PatternConfig {
  vendor: {
    explicitLabels: RegExp[];
    businessSuffixes: RegExp;
    capitalization: RegExp;
    excludePatterns: RegExp[];
  };
  invoiceNumber: {
    explicitLabels: RegExp[];
    numberPatterns: RegExp[];
  };
  date: {
    labelPatterns: RegExp[];
    dateFormats: Array<{ pattern: RegExp; score: number }>;
    contextKeywords: RegExp;
  };
  total: {
    explicitLabels: RegExp[];
    currencyPatterns: RegExp[];
  };
}

/**
 * Scoring configuration for extraction strategies
 */
export interface ScoringConfig {
  vendor: {
    explicitLabel: number;
    businessSuffix: number;
    capitalization: number;
    isolation: number;
    fontSize: number;
  };
  invoiceNumber: {
    explicitLabel: number;
    pattern: number;
    position: number;
  };
  date: {
    labeled: number;
    multiFormat: number;
    context: number;
  };
  total: {
    explicitLabel: number;
    position: number;
    largestAmount: number;
    lineItems: number;
  };
}

/**
 * Threshold configuration for various extraction heuristics
 */
export interface ThresholdConfig {
  lineGrouping: {
    yTolerance: number;      // Pixels to group items on same line
    xGapThreshold: number;   // Pixel gap to split blocks
  };
  positioning: {
    topThreshold: number;    // Normalized Y threshold for "top" area
    bottomThreshold: number; // Normalized Y threshold for "bottom" area
    rightSideX: number;      // X coordinate threshold for "right side"
  };
  validation: {
    minVendorLength: number;
    minInvoiceLength: number;
    maxTotalAmount: number;
    minDateYear: number;
  };
}

/**
 * Complete parser configuration
 */
export interface ParserConfig {
  patterns: PatternConfig;
  scoring: ScoringConfig;
  thresholds: ThresholdConfig;
}

// ============================================================================
// OCR Types
// ============================================================================

/**
 * OCR provider types
 */
export type OCRProvider = 'tesseract' | 'ocrspace' | 'azure' | 'google' | 'veryfi';

/**
 * OCR configuration for a provider
 */
export interface OCRConfig {
  provider: OCRProvider;
  apiKey?: string;
  endpoint?: string;
  language?: string;
  options?: Record<string, unknown>;
}

/**
 * Result from OCR processing
 */
export interface OCRResult {
  text: string;
  confidence: number;
  provider: OCRProvider;
  processingTime: number;
}

/**
 * Interface that all OCR providers must implement
 */
export interface IOCRProvider {
  readonly name: OCRProvider;
  processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult>;
  isAvailable(): Promise<boolean>;
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Base error for parser-related errors
 */
export class ParserError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'ParserError';
  }
}

/**
 * Error thrown when PDF parsing fails
 */
export class PDFParseError extends ParserError {
  constructor(message: string) {
    super(message, 'PDF_PARSE_ERROR');
    this.name = 'PDFParseError';
  }
}

/**
 * Error thrown when OCR processing fails
 */
export class OCRError extends ParserError {
  constructor(message: string, public readonly provider?: OCRProvider) {
    super(message, 'OCR_ERROR');
    this.name = 'OCRError';
  }
}

/**
 * Error thrown when field extraction fails
 */
export class ExtractionError extends ParserError {
  constructor(message: string, public readonly field?: FieldType) {
    super(message, 'EXTRACTION_ERROR');
    this.name = 'ExtractionError';
  }
}
