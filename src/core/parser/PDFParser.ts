/**
 * Main PDF Parser
 * Orchestrates extraction, analysis, and field extraction
 * Auto-detects digital vs scanned PDFs and routes accordingly
 */

import * as pdfjsLib from 'pdfjs-dist';
import { ParseResult, ParserConfig, StrategyMap, DocumentStructure, TextLine, TextItem } from '../../types';
import { PDFExtractor } from './PDFExtractor';
import { StructureAnalyzer } from './StructureAnalyzer';
import { FieldExtractor } from './FieldExtractor';
import { ResultValidator } from '../validation/ResultValidator';
import { PDFTypeDetector, PDFTypeResult } from './PDFTypeDetector';
import { PDFRenderer } from './PDFRenderer';
import { OCRManager } from '../ocr/OCRManager';
import { TesseractProvider } from '../ocr/TesseractProvider';
import { OCRSpaceProvider } from '../ocr/OCRSpaceProvider';
import { VeryfiProvider } from '../ocr/VeryfiProvider';
import { ImageCompressor } from '../../utils/ImageCompressor';
import { DEFAULT_CONFIG } from '../../config';

export interface VeryfiCredentials {
  clientId: string;
  username: string;
  apiKey: string;
}

export interface ParserOptions {
  ocrSpaceApiKey?: string;
  veryfiCredentials?: VeryfiCredentials;  // Premium OCR fallback
  forceOCR?: boolean;       // Force OCR even for digital PDFs
  forceDigital?: boolean;   // Skip OCR detection, treat as digital
}

export interface ExtendedParseResult extends ParseResult {
  pdfType: PDFTypeResult;
  ocrUsed: boolean;
}

export class PDFParser {
  private extractor: PDFExtractor;
  private analyzer: StructureAnalyzer;
  private fieldExtractor: FieldExtractor;
  private validator: ResultValidator;
  private typeDetector: PDFTypeDetector;
  private renderer: PDFRenderer;
  private compressor: ImageCompressor;
  private ocrManager: OCRManager | null = null;
  private config: ParserConfig;
  private options: ParserOptions;

  constructor(
    strategies: StrategyMap,
    config: ParserConfig = DEFAULT_CONFIG,
    options: ParserOptions = {}
  ) {
    this.config = config;
    this.options = options;
    this.extractor = new PDFExtractor();
    this.analyzer = new StructureAnalyzer();
    this.fieldExtractor = new FieldExtractor(strategies);
    this.validator = new ResultValidator(config);
    this.typeDetector = new PDFTypeDetector();
    this.renderer = new PDFRenderer();
    this.compressor = new ImageCompressor();

    // Initialize OCR manager with fallback chain
    this.initializeOCR(options);
  }

  /**
   * Initialize OCR manager with available providers
   * Chain: Tesseract (free) → OCR.space (free) → Veryfi (premium fallback)
   */
  private initializeOCR(options: ParserOptions): void {
    const providers = [];

    // Tesseract.js is always available (free, client-side)
    providers.push(new TesseractProvider('eng'));

    // Add OCR.space if API key provided
    if (options.ocrSpaceApiKey) {
      providers.push(new OCRSpaceProvider(options.ocrSpaceApiKey));
    }

    // Add Veryfi as premium fallback (only used if others fail/low confidence)
    if (options.veryfiCredentials) {
      providers.push(new VeryfiProvider(options.veryfiCredentials));
    }

    this.ocrManager = new OCRManager({
      providers,
      minConfidence: 0.6,
    });
  }

  /**
   * Parse PDF and extract invoice data
   * Auto-detects digital vs scanned and routes accordingly
   */
  async parse(pdf: pdfjsLib.PDFDocumentProxy): Promise<ExtendedParseResult> {
    // Step 1: Detect PDF type
    const pdfType = await this.typeDetector.detect(pdf);
    console.log(`PDF Type: ${pdfType.type} (confidence: ${(pdfType.confidence * 100).toFixed(1)}%, avgChars: ${pdfType.avgCharsPerPage.toFixed(0)})`);

    let structure: DocumentStructure;
    let ocrUsed = false;

    // Step 2: Extract text based on PDF type
    if (this.options.forceDigital || (pdfType.type === 'digital' && !this.options.forceOCR)) {
      // Digital PDF - use PDF.js text extraction
      const pages = await this.extractor.extractPages(pdf);
      structure = this.analyzer.analyze(pages);
    } else {
      // Scanned PDF - use OCR
      console.log('Using OCR for scanned PDF...');
      structure = await this.extractWithOCR(pdf);
      ocrUsed = true;
    }

    // Step 3: Extract fields using strategies
    const extracted = this.fieldExtractor.extract(structure);

    // Step 4: Validate results
    const validation = this.validator.validate(extracted);

    // Combine into final result
    const result: ExtendedParseResult = {
      ...extracted,
      validation,
      pdfType,
      ocrUsed,
    };

    return result;
  }

  /**
   * Extract text from PDF using OCR
   */
  private async extractWithOCR(pdf: pdfjsLib.PDFDocumentProxy): Promise<DocumentStructure> {
    if (!this.ocrManager) {
      throw new Error('OCR manager not initialized');
    }

    const lines: TextLine[] = [];
    const debug: string[] = [];

    // Render each page and run OCR
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      console.log(`OCR processing page ${pageNum}/${pdf.numPages}...`);

      // Render page to image
      const rendered = await this.renderer.renderPage(pdf, pageNum, { scale: 2.0 });

      // Compress if needed (for OCR.space 1MB limit and faster Tesseract)
      let imageData = rendered.imageData;
      if (this.compressor.needsCompression(imageData)) {
        console.log(`Compressing image (${(imageData.size / 1024).toFixed(0)}KB)...`);
        imageData = await this.compressor.compress(imageData);
      }

      // Run OCR
      const ocrResult = await this.ocrManager.processImage(imageData);
      debug.push(`Page ${pageNum} OCR: ${ocrResult.provider}, confidence: ${(ocrResult.confidence * 100).toFixed(1)}%`);

      // Parse OCR text into lines
      const pageLines = this.parseOCRText(ocrResult.text, pageNum, rendered.height);
      lines.push(...pageLines);
    }

    return { lines, debug };
  }

  /**
   * Parse OCR text into structured lines
   */
  private parseOCRText(text: string, _pageNum: number, pageHeight: number): TextLine[] {
    const rawLines = text.split('\n').filter(line => line.trim());
    const lines: TextLine[] = [];

    rawLines.forEach((lineText, index) => {
      // Estimate Y position based on line index
      const estimatedY = (index / rawLines.length) * pageHeight;
      const normalizedY = index / rawLines.length;

      const textItem: TextItem = {
        text: lineText.trim(),
        x: 0,
        y: estimatedY,
        width: lineText.length * 8, // Rough estimate
        height: 12,
      };

      lines.push({
        y: estimatedY,
        blocks: [{
          text: lineText.trim(),
          x: 0,
          y: estimatedY,
          items: [textItem],
        }],
        fullText: lineText.trim(),
        normalizedY,
        isTop: normalizedY < 0.2,
        isBottom: normalizedY > 0.8,
      });
    });

    return lines;
  }

  /**
   * Get current configuration
   */
  getConfig(): ParserConfig {
    return this.config;
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.renderer.dispose();
    this.compressor.dispose();
  }
}
