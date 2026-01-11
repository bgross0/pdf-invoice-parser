/**
 * OCR Manager - Orchestrates multiple OCR providers with fallback
 * Tries providers in order until one succeeds
 */

import { IOCRProvider, OCRResult, OCRError } from '../../types';

export interface OCRManagerConfig {
  providers: IOCRProvider[];
  minConfidence?: number;  // Minimum confidence to accept result (0-1)
}

export class OCRManager {
  private providers: IOCRProvider[];
  private minConfidence: number;

  constructor(config: OCRManagerConfig) {
    this.providers = config.providers;
    this.minConfidence = config.minConfidence ?? 0.7;
  }

  /**
   * Process image with fallback chain
   * Tries each provider in order until one succeeds with sufficient confidence
   */
  async processImage(imageData: ArrayBuffer | Blob): Promise<OCRResult> {
    const errors: Array<{ provider: string; error: Error }> = [];

    for (const provider of this.providers) {
      try {
        // Check if provider is available
        const isAvailable = await provider.isAvailable();
        if (!isAvailable) {
          continue;
        }

        // Try processing
        const result = await provider.processImage(imageData);

        // Check confidence threshold
        if (result.confidence >= this.minConfidence) {
          return result;
        }

        // Log low confidence for debugging
        console.warn(
          `${provider.name} returned low confidence: ${result.confidence}`
        );
      } catch (error) {
        errors.push({
          provider: provider.name,
          error: error instanceof Error ? error : new Error(String(error)),
        });
        // Continue to next provider
      }
    }

    // All providers failed
    const errorMessage = errors
      .map((e) => `${e.provider}: ${e.error.message}`)
      .join('; ');

    throw new OCRError(
      `All OCR providers failed. Errors: ${errorMessage}`
    );
  }

  /**
   * Add a provider to the fallback chain
   */
  addProvider(provider: IOCRProvider): void {
    this.providers.push(provider);
  }

  /**
   * Remove a provider from the chain
   */
  removeProvider(providerName: string): void {
    this.providers = this.providers.filter((p) => p.name !== providerName);
  }

  /**
   * Get list of available providers
   */
  async getAvailableProviders(): Promise<string[]> {
    const available: string[] = [];

    for (const provider of this.providers) {
      try {
        const isAvailable = await provider.isAvailable();
        if (isAvailable) {
          available.push(provider.name);
        }
      } catch {
        // Skip providers that error during availability check
      }
    }

    return available;
  }
}
