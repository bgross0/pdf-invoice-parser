/**
 * PDF Type Detection
 * Determines if a PDF is digital (has embedded text) or scanned (image-based)
 */

import * as pdfjsLib from 'pdfjs-dist';

export interface PDFTypeResult {
  type: 'digital' | 'scanned';
  confidence: number;
  textDensity: number;
  pageCount: number;
  totalChars: number;
  avgCharsPerPage: number;
}

// Thresholds for detection
const MIN_CHARS_PER_PAGE = 50;        // Below this = likely scanned
const HIGH_CONFIDENCE_THRESHOLD = 200; // Above this = definitely digital

export class PDFTypeDetector {
  /**
   * Analyze PDF to determine if it's digital or scanned
   */
  async detect(pdf: pdfjsLib.PDFDocumentProxy): Promise<PDFTypeResult> {
    let totalChars = 0;
    const pageCount = pdf.numPages;

    // Sample text from each page
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      // Count characters from text items
      for (const item of textContent.items) {
        if ('str' in item && item.str) {
          totalChars += item.str.trim().length;
        }
      }
    }

    const avgCharsPerPage = totalChars / pageCount;

    // Determine type based on text density
    let type: 'digital' | 'scanned';
    let confidence: number;

    if (avgCharsPerPage >= HIGH_CONFIDENCE_THRESHOLD) {
      type = 'digital';
      confidence = 0.95;
    } else if (avgCharsPerPage >= MIN_CHARS_PER_PAGE) {
      type = 'digital';
      // Lower confidence for sparse text
      confidence = 0.7 + (avgCharsPerPage / HIGH_CONFIDENCE_THRESHOLD) * 0.25;
    } else if (avgCharsPerPage > 10) {
      // Very sparse text - might be scanned with some embedded text
      type = 'scanned';
      confidence = 0.6;
    } else {
      // Almost no text - definitely scanned
      type = 'scanned';
      confidence = 0.95;
    }

    return {
      type,
      confidence: Math.min(confidence, 1.0),
      textDensity: avgCharsPerPage,
      pageCount,
      totalChars,
      avgCharsPerPage,
    };
  }
}
