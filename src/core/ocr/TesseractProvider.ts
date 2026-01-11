/**
 * Tesseract.js OCR Provider
 * 100% free, client-side, works offline
 * Accuracy: 90-95% depending on image quality
 */

import { OCRResult } from '../../types';
import { BaseOCRProvider } from './BaseOCRProvider';

// Use global Tesseract from CDN
declare const Tesseract: {
  createWorker: (lang: string) => Promise<TesseractWorker>;
};

interface TesseractWorker {
  recognize: (image: Blob) => Promise<{ data: { text: string; confidence: number } }>;
  terminate: () => Promise<void>;
}

export class TesseractProvider extends BaseOCRProvider {
  readonly name = 'tesseract' as const;
  private worker: TesseractWorker | null = null;
  private isInitialized = false;
  private language: string;

  constructor(language: string = 'eng') {
    super();
    this.language = language;
  }

  /**
   * Initialize Tesseract worker (lazy loading)
   */
  private async initialize(): Promise<void> {
    if (this.isInitialized && this.worker) {
      return;
    }

    try {
      if (typeof Tesseract === 'undefined') {
        this.throwError('Tesseract.js not loaded. Include the CDN script.');
      }
      this.worker = await Tesseract.createWorker(this.language);
      this.isInitialized = true;
    } catch (error) {
      this.throwError(
        `Failed to initialize Tesseract: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Process image with Tesseract.js
   */
  async processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult> {
    this.validateImageData(imageData);
    const startTime = Date.now();

    await this.initialize();

    if (!this.worker) {
      this.throwError('Tesseract worker not initialized');
    }

    try {
      // Convert ArrayBuffer to Blob if needed
      const blob =
        imageData instanceof Blob
          ? imageData
          : new Blob([imageData], { type: 'image/png' });

      // Perform OCR
      const result = await this.worker.recognize(blob);

      // Extract text and confidence
      const text = result.data.text.trim();
      const confidence = result.data.confidence / 100; // Tesseract returns 0-100

      return this.createResult(text, confidence, startTime);
    } catch (error) {
      this.throwError(
        `Tesseract OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Check if Tesseract is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      return this.worker !== null;
    } catch {
      return false;
    }
  }

  /**
   * Clean up worker
   */
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }
}
