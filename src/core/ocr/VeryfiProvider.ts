/**
 * Veryfi API Provider
 * Premium receipt/invoice parsing with high accuracy
 * Returns structured data converted to text for compatibility
 */

import { OCRResult, OCRProvider } from '../../types';
import { BaseOCRProvider } from './BaseOCRProvider';

interface VeryfiConfig {
  clientId: string;
  username: string;
  apiKey: string;
}

interface VeryfiResponse {
  vendor?: { name?: string; address?: string };
  date?: string;
  total?: number;
  subtotal?: number;
  tax?: number;
  invoice_number?: string;
  line_items?: Array<{ description?: string; total?: number }>;
  ocr_text?: string;
  confidence?: number;
}

export class VeryfiProvider extends BaseOCRProvider {
  readonly name: OCRProvider = 'veryfi';
  private config: VeryfiConfig;

  constructor(config: VeryfiConfig) {
    super();
    this.config = config;
  }

  /**
   * Check if Veryfi is available (has all required credentials)
   */
  async isAvailable(): Promise<boolean> {
    return !!(this.config.clientId && this.config.username && this.config.apiKey);
  }

  /**
   * Process image with Veryfi API
   */
  async processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult> {
    const startTime = Date.now();
    this.validateImageData(imageData);

    if (!(await this.isAvailable())) {
      this.throwError('Veryfi credentials not configured');
    }

    try {
      // 1. Convert image to Base64
      const base64Data = await this.toBase64(imageData);

      // 2. Prepare Payload
      const payload = {
        file_data: base64Data,
        file_name: 'invoice.jpg',
        auto_delete: true,
      };

      // 3. Call Veryfi API
      const response = await fetch('https://api.veryfi.com/api/v8/partner/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Client-Id': this.config.clientId,
          'Authorization': `apikey ${this.config.username}:${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        this.throwError(`Veryfi API Error ${response.status}: ${errText}`);
      }

      const data: VeryfiResponse = await response.json();

      // 4. Convert structured data to text for compatibility with existing parsers
      const optimizedText = this.formatStructuredData(data);

      return this.createResult(
        optimizedText,
        data.confidence ?? 0.95,
        startTime
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'OCRError') {
        throw error;
      }
      this.throwError(
        `Veryfi request failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Format Veryfi's structured data as text for regex parsers
   * Appends explicit key-value pairs that existing strategies can match
   */
  private formatStructuredData(data: VeryfiResponse): string {
    const structuredBlock = [
      '--- VERYFI EXTRACTED DATA ---',
      data.vendor?.name ? `Vendor: ${data.vendor.name}` : '',
      data.date ? `Date: ${data.date}` : '',
      data.total !== undefined ? `Total: $${data.total.toFixed(2)}` : '',
      data.invoice_number ? `Invoice Number: ${data.invoice_number}` : '',
      data.tax !== undefined ? `Tax: $${data.tax.toFixed(2)}` : '',
      data.subtotal !== undefined ? `Subtotal: $${data.subtotal.toFixed(2)}` : '',
      '----------------------------',
    ]
      .filter(Boolean)
      .join('\n');

    // Return raw OCR text + structured hints
    return `${data.ocr_text || ''}\n\n${structuredBlock}`;
  }

  /**
   * Convert ArrayBuffer or Blob to Base64 string
   */
  private async toBase64(data: ArrayBuffer | Blob): Promise<string> {
    let arrayBuffer: ArrayBuffer;

    if (data instanceof Blob) {
      arrayBuffer = await data.arrayBuffer();
    } else {
      arrayBuffer = data;
    }

    // Browser-compatible Base64 encoding
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}
