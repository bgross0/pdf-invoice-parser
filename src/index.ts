/**
 * PDF Invoice Parser - Main Entry Point
 * Refactored from v2.html with proper architecture
 */

// Core exports
export { PDFParser } from './core/parser/PDFParser';
export type { ParserOptions, ExtendedParseResult } from './core/parser/PDFParser';
export { PDFExtractor } from './core/parser/PDFExtractor';
export { StructureAnalyzer } from './core/parser/StructureAnalyzer';
export { FieldExtractor } from './core/parser/FieldExtractor';
export { PDFTypeDetector } from './core/parser/PDFTypeDetector';
export type { PDFTypeResult } from './core/parser/PDFTypeDetector';
export { PDFRenderer } from './core/parser/PDFRenderer';
export type { RenderedPage, RenderOptions } from './core/parser/PDFRenderer';
export { ResultValidator } from './core/validation/ResultValidator';

// OCR exports
export { OCRManager } from './core/ocr/OCRManager';
export { TesseractProvider } from './core/ocr/TesseractProvider';
export { OCRSpaceProvider } from './core/ocr/OCRSpaceProvider';
export { AzureProvider } from './core/ocr/AzureProvider';
export { VeryfiProvider } from './core/ocr/VeryfiProvider';
export type { IOCRProvider, OCRConfig, OCRResult } from './types';

// Strategy exports
export { DEFAULT_STRATEGIES } from './core/strategies';
export * as VendorStrategies from './core/strategies/VendorStrategies';
export * as InvoiceStrategies from './core/strategies/InvoiceStrategies';
export * as DateStrategies from './core/strategies/DateStrategies';
export * as TotalStrategies from './core/strategies/TotalStrategies';

// Configuration exports
export { DEFAULT_CONFIG, PATTERNS, SCORING, THRESHOLDS } from './config';
export type { ParserConfig, PatternConfig, ScoringConfig, ThresholdConfig } from './types';

// Utility exports
export { DateNormalizer, TextCleaner, ImageCompressor } from './utils';
export type { CompressionOptions } from './utils';

// Type exports
export type {
  ParseResult,
  Candidate,
  DocumentStructure,
  TextLine,
  TextBlock,
  TextItem,
  PDFPage,
  ValidationIssue,
  FieldType,
  StrategyMap,
  ExtractionStrategy,
} from './types';

// Error exports
export {
  ParserError,
  PDFParseError,
  OCRError,
  ExtractionError,
} from './types';
