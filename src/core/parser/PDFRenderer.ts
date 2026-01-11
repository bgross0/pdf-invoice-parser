/**
 * PDF Page Renderer
 * Renders PDF pages to images for OCR processing
 */

import * as pdfjsLib from 'pdfjs-dist';

export interface RenderedPage {
  pageNum: number;
  imageData: Blob;
  width: number;
  height: number;
}

export interface RenderOptions {
  scale?: number;      // Render scale (default 2.0 for better OCR)
  format?: 'png' | 'jpeg';
  quality?: number;    // JPEG quality 0-1
}

const DEFAULT_OPTIONS: Required<RenderOptions> = {
  scale: 2.0,         // 2x scale for better OCR accuracy
  format: 'png',
  quality: 0.95,
};

export class PDFRenderer {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;

  constructor() {
    // Create canvas lazily when needed
  }

  /**
   * Ensure canvas is available
   */
  private ensureCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      const ctx = this.canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to get 2D canvas context');
      }
      this.ctx = ctx;
    }
    return { canvas: this.canvas, ctx: this.ctx! };
  }

  /**
   * Render a single PDF page to an image
   */
  async renderPage(
    pdf: pdfjsLib.PDFDocumentProxy,
    pageNum: number,
    options: RenderOptions = {}
  ): Promise<RenderedPage> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const { canvas, ctx } = this.ensureCanvas();

    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: opts.scale });

    // Resize canvas to match page
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // Clear canvas
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Render PDF page to canvas
    await page.render({
      canvasContext: ctx,
      viewport: viewport,
    }).promise;

    // Convert to blob
    const mimeType = opts.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const imageData = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to convert canvas to blob'));
          }
        },
        mimeType,
        opts.quality
      );
    });

    return {
      pageNum,
      imageData,
      width: viewport.width,
      height: viewport.height,
    };
  }

  /**
   * Render all pages of a PDF to images
   */
  async renderAllPages(
    pdf: pdfjsLib.PDFDocumentProxy,
    options: RenderOptions = {}
  ): Promise<RenderedPage[]> {
    const pages: RenderedPage[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const rendered = await this.renderPage(pdf, pageNum, options);
      pages.push(rendered);
    }

    return pages;
  }

  /**
   * Clean up canvas resources
   */
  dispose(): void {
    this.canvas = null;
    this.ctx = null;
  }
}
