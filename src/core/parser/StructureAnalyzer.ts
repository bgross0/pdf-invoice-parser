/**
 * Document Structure Analysis
 * Groups text items into lines and blocks with spatial awareness
 * Original: v2.html:218-297
 */

import { PDFPage, DocumentStructure, TextLine, TextBlock } from '../../types';
import { THRESHOLDS } from '../../config';

export class StructureAnalyzer {
  /**
   * Analyze document structure from extracted pages
   */
  analyze(pages: PDFPage[]): DocumentStructure {
    const lines: TextLine[] = [];
    const debug: string[] = [];

    // Process each page
    for (const page of pages) {
      const pageLines = this.groupIntoLines(page);
      lines.push(...pageLines);
    }

    // Normalize positions (0 = top, 1 = bottom)
    this.normalizePositions(lines);

    return { lines, debug };
  }

  /**
   * Group text items into lines based on Y position
   */
  private groupIntoLines(page: PDFPage): TextLine[] {
    const lineMap = new Map<number, typeof page.items>();

    // Group items by Y position
    for (const item of page.items) {
      // Round Y to nearest threshold to group items on same line
      const lineY =
        Math.round(item.y / THRESHOLDS.lineGrouping.yTolerance) *
        THRESHOLDS.lineGrouping.yTolerance;

      if (!lineMap.has(lineY)) {
        lineMap.set(lineY, []);
      }
      lineMap.get(lineY)!.push(item);
    }

    // Convert map to sorted lines
    const lines = Array.from(lineMap.entries())
      .sort((a, b) => a[0] - b[0]) // Sort by Y position (top to bottom)
      .map(([y, items]) => {
        // Sort items in line by X position (left to right)
        items.sort((a, b) => a.x - b.x);

        // Merge items into text blocks based on horizontal gaps
        const blocks = this.mergeIntoBlocks(items, y);

        // Full line text
        const fullText = items.map((item) => item.text).join(' ');

        return {
          y,
          blocks,
          fullText,
          normalizedY: 0, // Will be set later
          isTop: false,
          isBottom: false,
        };
      });

    return lines;
  }

  /**
   * Merge text items into blocks based on horizontal gaps
   */
  private mergeIntoBlocks(items: PDFPage['items'], y: number): TextBlock[] {
    if (items.length === 0) {
      return [];
    }

    const blocks: TextBlock[] = [];
    let currentBlock = [items[0]];

    for (let i = 1; i < items.length; i++) {
      const gap = items[i].x - (items[i - 1].x + items[i - 1].width);

      // If gap exceeds threshold, start new block
      if (gap > THRESHOLDS.lineGrouping.xGapThreshold) {
        blocks.push({
          text: currentBlock.map((item) => item.text).join(' '),
          x: currentBlock[0].x,
          y,
          items: currentBlock,
        });
        currentBlock = [items[i]];
      } else {
        currentBlock.push(items[i]);
      }
    }

    // Add last block
    blocks.push({
      text: currentBlock.map((item) => item.text).join(' '),
      x: currentBlock[0].x,
      y,
      items: currentBlock,
    });

    return blocks;
  }

  /**
   * Normalize Y positions to 0-1 range and mark top/bottom areas
   */
  private normalizePositions(lines: TextLine[]): void {
    if (lines.length === 0) {
      return;
    }

    const minY = Math.min(...lines.map((l) => l.y));
    const maxY = Math.max(...lines.map((l) => l.y));
    const range = maxY - minY || 1; // Avoid division by zero

    for (const line of lines) {
      line.normalizedY = (line.y - minY) / range;
      line.isTop = line.normalizedY < THRESHOLDS.positioning.topThreshold;
      line.isBottom = line.normalizedY > THRESHOLDS.positioning.bottomThreshold;
    }
  }
}
