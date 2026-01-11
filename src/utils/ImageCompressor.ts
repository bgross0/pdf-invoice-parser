/**
 * Image Compressor
 * Resizes and compresses images for optimal OCR processing
 */

export interface CompressionOptions {
  maxWidth?: number;      // Max width in pixels (default 2500)
  maxHeight?: number;     // Max height in pixels (default 3500)
  quality?: number;       // JPEG quality 0-1 (default 0.85)
  maxSizeKB?: number;     // Target max file size in KB (default 900 for OCR.space)
}

const DEFAULT_OPTIONS: Required<CompressionOptions> = {
  maxWidth: 2500,         // Good for OCR - not too small
  maxHeight: 3500,        // Handles portrait documents
  quality: 0.85,
  maxSizeKB: 900,         // Under 1MB limit for OCR.space
};

export class ImageCompressor {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;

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
   * Compress a Blob image to target size
   */
  async compress(imageBlob: Blob, options: CompressionOptions = {}): Promise<Blob> {
    const opts = { ...DEFAULT_OPTIONS, ...options };

    // Load image
    const img = await this.loadImage(imageBlob);

    // Calculate new dimensions
    const { width, height } = this.calculateDimensions(
      img.width,
      img.height,
      opts.maxWidth,
      opts.maxHeight
    );

    // Draw to canvas
    const { canvas, ctx } = this.ensureCanvas();
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Try to hit target size with progressive quality reduction
    let quality = opts.quality;
    let result = await this.canvasToBlob(canvas, quality);

    // If still too large, reduce quality
    while (result.size > opts.maxSizeKB * 1024 && quality > 0.3) {
      quality -= 0.1;
      result = await this.canvasToBlob(canvas, quality);
    }

    // If still too large, reduce dimensions
    if (result.size > opts.maxSizeKB * 1024) {
      return this.compress(imageBlob, {
        ...opts,
        maxWidth: Math.round(opts.maxWidth * 0.8),
        maxHeight: Math.round(opts.maxHeight * 0.8),
      });
    }

    console.log(`Image compressed: ${(imageBlob.size / 1024).toFixed(0)}KB → ${(result.size / 1024).toFixed(0)}KB (${width}x${height}, q=${quality.toFixed(2)})`);

    return result;
  }

  /**
   * Load image from Blob
   */
  private loadImage(blob: Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }

  /**
   * Calculate dimensions maintaining aspect ratio
   */
  private calculateDimensions(
    origWidth: number,
    origHeight: number,
    maxWidth: number,
    maxHeight: number
  ): { width: number; height: number } {
    let width = origWidth;
    let height = origHeight;

    // Scale down if needed
    if (width > maxWidth) {
      height = Math.round(height * (maxWidth / width));
      width = maxWidth;
    }

    if (height > maxHeight) {
      width = Math.round(width * (maxHeight / height));
      height = maxHeight;
    }

    return { width, height };
  }

  /**
   * Convert canvas to Blob
   */
  private canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to convert canvas to blob'));
          }
        },
        'image/jpeg',
        quality
      );
    });
  }

  /**
   * Check if image needs compression
   */
  needsCompression(blob: Blob, maxSizeKB: number = 900): boolean {
    return blob.size > maxSizeKB * 1024;
  }

  dispose(): void {
    this.canvas = null;
    this.ctx = null;
  }
}
