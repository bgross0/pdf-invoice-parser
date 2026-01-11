/**
 * OCR.space API Provider
 * Free tier: 25,000 requests/month
 * Accuracy: 95-97%
 */

import { OCRResult } from '../../types';
import { BaseOCRProvider } from './BaseOCRProvider';

interface OCRSpaceResponse {
  ParsedResults?: Array<{
    ParsedText: string;
    FileParseExitCode: number;
    ErrorMessage?: string;
    ErrorDetails?: string;
  }>;
  OCRExitCode: number;
  IsErroredOnProcessing: boolean;
  ErrorMessage?: string[];
  ErrorDetails?: string;
}

export class OCRSpaceProvider extends BaseOCRProvider {
  readonly name = 'ocrspace' as const;
  private apiKey: string;
  private endpoint: string;

  constructor(
    apiKey: string,
    endpoint: string = 'https://api.ocr.space/parse/image'
  ) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint;
  }

  /**
   * Process image with OCR.space API
   */
  async processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult> {
    this.validateImageData(imageData);
    const startTime = Date.now();

    if (!this.apiKey) {
      this.throwError('OCR.space API key not configured');
    }

    try {
      // Prepare form data
      const formData = new FormData();
      const blob =
        imageData instanceof Blob
          ? imageData
          : new Blob([imageData], { type: 'image/png' });

      formData.append('file', blob, 'image.png');
      formData.append('apikey', this.apiKey);
      formData.append('language', 'eng');
      formData.append('isOverlayRequired', 'false');
      formData.append('detectOrientation', 'true');
      formData.append('scale', 'true');

      // Call API
      const response = await fetch(this.endpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        this.throwError(`OCR.space API request failed: ${response.statusText}`);
      }

      const data = (await response.json()) as OCRSpaceResponse;

      // Check for errors
      if (data.IsErroredOnProcessing) {
        const errorMsg =
          data.ErrorMessage?.join(', ') ||
          data.ErrorDetails ||
          'Unknown error';
        this.throwError(`OCR.space processing error: ${errorMsg}`);
      }

      // Extract text
      if (!data.ParsedResults || data.ParsedResults.length === 0) {
        this.throwError('No OCR results returned from OCR.space');
      }

      const result = data.ParsedResults[0];
      if (result.FileParseExitCode !== 1) {
        this.throwError(
          `OCR.space parse error: ${result.ErrorMessage || result.ErrorDetails || 'Unknown error'}`
        );
      }

      const text = result.ParsedText.trim();

      // OCR.space doesn't provide confidence score, so we estimate based on success
      const confidence = text.length > 0 ? 0.95 : 0.0;

      return this.createResult(text, confidence, startTime);
    } catch (error) {
      if (error instanceof Error && error.name === 'OCRError') {
        throw error;
      }
      this.throwError(
        `OCR.space request failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Check if OCR.space is available (has API key)
   */
  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey);
  }
}
