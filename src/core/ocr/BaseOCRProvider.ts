/**
 * Base class for OCR providers
 * Provides common functionality and interface
 */

import { IOCRProvider, OCRProvider, OCRResult, OCRError } from '../../types';

export abstract class BaseOCRProvider implements IOCRProvider {
  abstract readonly name: OCRProvider;

  /**
   * Process an image and extract text
   */
  abstract processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult>;

  /**
   * Check if this provider is available/configured
   */
  abstract isAvailable(): Promise<boolean>;

  /**
   * Helper to create OCRResult with timing
   */
  protected createResult(
    text: string,
    confidence: number,
    startTime: number
  ): OCRResult {
    return {
      text,
      confidence,
      provider: this.name,
      processingTime: Date.now() - startTime,
    };
  }

  /**
   * Helper to throw OCR errors
   */
  protected throwError(message: string): never {
    throw new OCRError(message, this.name);
  }

  /**
   * Validate image data
   */
  protected validateImageData(data: ArrayBuffer | Blob): void {
    if (!data) {
      this.throwError('Image data is required');
    }

    if (data instanceof Blob && data.size === 0) {
      this.throwError('Image data is empty');
    }

    if (data instanceof ArrayBuffer && data.byteLength === 0) {
      this.throwError('Image data is empty');
    }
  }
}
