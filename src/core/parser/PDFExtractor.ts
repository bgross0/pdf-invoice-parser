/**
 * PDF Text Extraction
 * Uses PDF.js to extract text with positioning information
 * Original: v2.html:188-216
 */

import * as pdfjsLib from 'pdfjs-dist';
import { PDFPage, TextItem, PDFParseError } from '../../types';

export class PDFExtractor {
  /**
   * Extract all text from PDF with positioning
   */
  async extractPages(pdf: pdfjsLib.PDFDocumentProxy): Promise<PDFPage[]> {
    const pages: PDFPage[] = [];

    try {
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await this.extractPage(pdf, pageNum);
        pages.push(page);
      }

      return pages;
    } catch (error) {
      throw new PDFParseError(
        `Failed to extract PDF pages: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Extract single page
   */
  private async extractPage(
    pdf: pdfjsLib.PDFDocumentProxy,
    pageNum: number
  ): Promise<PDFPage> {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    // Extract all text items with positions
    const items = textContent.items
      .filter((item) => 'str' in item && item.str && item.str.trim())
      .map((item) => {
        // Type guard - we know these are TextItem objects from the filter
        const textItem = item as { str: string; transform: number[]; width?: number; height?: number };
        return {
          text: textItem.str,
          x: Math.round(textItem.transform[4]),
          y: Math.round(viewport.height - textItem.transform[5]), // Normalize Y (flip vertical axis)
          width: textItem.width || 0,
          height: textItem.height || 0,
        } as TextItem;
      });

    return {
      num: pageNum,
      width: viewport.width,
      height: viewport.height,
      items,
    };
  }
}
