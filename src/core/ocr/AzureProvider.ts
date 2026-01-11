/**
 * Azure Computer Vision OCR Provider
 * Free tier: 5,000 requests/month
 * Paid: $1/1000 requests
 * Accuracy: 98-99%
 */

import { OCRResult } from '../../types';
import { BaseOCRProvider } from './BaseOCRProvider';

interface AzureOCRResponse {
  status: string;
  analyzeResult?: {
    readResults: Array<{
      page: number;
      lines: Array<{
        text: string;
        boundingBox: number[];
      }>;
    }>;
  };
}

export class AzureProvider extends BaseOCRProvider {
  readonly name = 'azure' as const;
  private apiKey: string;
  private endpoint: string;

  constructor(apiKey: string, endpoint: string) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint;
  }

  /**
   * Process image with Azure Computer Vision Read API
   */
  async processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult> {
    this.validateImageData(imageData);
    const startTime = Date.now();

    if (!this.apiKey || !this.endpoint) {
      this.throwError('Azure API key and endpoint required');
    }

    try {
      // Convert to blob
      const blob =
        imageData instanceof Blob
          ? imageData
          : new Blob([imageData], { type: 'image/png' });

      // Step 1: Submit image for analysis
      const analyzeUrl = `${this.endpoint}/vision/v3.2/read/analyze`;
      const analyzeResponse = await fetch(analyzeUrl, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': this.apiKey,
          'Content-Type': 'application/octet-stream',
        },
        body: blob,
      });

      if (!analyzeResponse.ok) {
        this.throwError(
          `Azure analyze request failed: ${analyzeResponse.statusText}`
        );
      }

      // Get operation location for polling
      const operationLocation = analyzeResponse.headers.get(
        'Operation-Location'
      );
      if (!operationLocation) {
        this.throwError('Azure did not return operation location');
      }

      // Step 2: Poll for results
      const result = await this.pollForResults(operationLocation);

      return this.createResult(result.text, result.confidence, startTime);
    } catch (error) {
      if (error instanceof Error && error.name === 'OCRError') {
        throw error;
      }
      this.throwError(
        `Azure OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Poll Azure API for OCR results
   */
  private async pollForResults(
    operationUrl: string,
    maxAttempts: number = 10
  ): Promise<{ text: string; confidence: number }> {
    for (let i = 0; i < maxAttempts; i++) {
      await this.sleep(1000); // Wait 1 second between polls

      const response = await fetch(operationUrl, {
        headers: {
          'Ocp-Apim-Subscription-Key': this.apiKey,
        },
      });

      if (!response.ok) {
        this.throwError(`Azure polling failed: ${response.statusText}`);
      }

      const data = (await response.json()) as AzureOCRResponse;

      if (data.status === 'succeeded') {
        return this.extractTextFromResults(data);
      } else if (data.status === 'failed') {
        this.throwError('Azure OCR processing failed');
      }

      // Status is still "running", continue polling
    }

    this.throwError('Azure OCR timeout - results not ready');
  }

  /**
   * Extract text from Azure response
   */
  private extractTextFromResults(data: AzureOCRResponse): {
    text: string;
    confidence: number;
  } {
    if (!data.analyzeResult || !data.analyzeResult.readResults) {
      return { text: '', confidence: 0 };
    }

    const allLines: string[] = [];
    for (const page of data.analyzeResult.readResults) {
      for (const line of page.lines) {
        allLines.push(line.text);
      }
    }

    const text = allLines.join('\n');

    // Azure doesn't provide per-word confidence in v3.2 API
    // Estimate high confidence if we got text back
    const confidence = text.length > 0 ? 0.98 : 0.0;

    return { text, confidence };
  }

  /**
   * Sleep helper for polling
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check if Azure is available (has credentials)
   */
  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey && this.endpoint);
  }
}
