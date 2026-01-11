/**
 * Text cleaning utilities
 * Handles vendor name cleanup, field label removal, and OCR artifact correction.
 */

export class TextCleaner {
  /**
   * Clean OCR noise and artifacts from the edges of text.
   * Removes stray pipes, brackets, underscores, and common edge garbage.
   * Example: "(| Dona Mercedes |" -> "Dona Mercedes"
   */
  static cleanOCRNoise(text: string): string {
    if (!text) return '';

    let cleaned = text;

    // 1. Remove noise characters from the start (left edge)
    // Matches: |, (, [, {, _, and spaces
    cleaned = cleaned.replace(/^[\s|(\[{\-_]+/, '');

    // 2. Remove noise characters from the end (right edge)
    // Matches: |, ), ], }, _, and spaces
    cleaned = cleaned.replace(/[\s|)\}\]\-_]+$/, '');

    // 3. Remove isolated pipes/underscores in the middle that look like table artifacts
    // e.g., "Word | Word" -> "Word Word"
    cleaned = cleaned.replace(/\s+[|_]\s+/g, ' ');

    return cleaned.trim();
  }

  /**
   * Fix common OCR errors in numeric contexts.
   * Useful for prices, quantities, and IDs.
   * Example: "1O.00" -> "10.00", "S9.99" -> "59.99"
   */
  static fixCommonNumericScannos(text: string): string {
    if (!text) return '';

    return text
      .replace(/O/g, '0')
      .replace(/o/g, '0')
      .replace(/[lI]/g, '1') // l and I to 1
      .replace(/Z/g, '2')
      .replace(/S/g, '5')
      .replace(/B/g, '8')
      .replace(/G/g, '6')
      .replace(/\s/g, ''); // Remove spaces in strictly numeric contexts
  }

  /**
   * Fuzzy match two strings with a tolerance threshold.
   * Useful for matching headers like "TOTAL" vs "T0TAL" or "SUB TOTAL".
   *
   * @param text The text to check (e.g., "Sub-Total")
   * @param keyword The keyword to match against (e.g., "SUBTOTAL")
   * @param threshold Max edits allowed (default 1)
   */
  static isFuzzyMatch(text: string, keyword: string, threshold: number = 1): boolean {
    if (!text || !keyword) return false;

    const normalizedText = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const normalizedKeyword = keyword.toUpperCase().replace(/[^A-Z0-9]/g, '');

    // Exact match after normalization
    if (normalizedText === normalizedKeyword) return true;

    // Contains match (if text is longer, e.g. "Total Amount")
    if (normalizedText.includes(normalizedKeyword)) return true;

    return this.levenshteinDistance(normalizedText, normalizedKeyword) <= threshold;
  }

  /**
   * Calculate Levenshtein distance between two strings
   * Private helper for fuzzy matching
   */
  private static levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            Math.min(
              matrix[i][j - 1] + 1, // insertion
              matrix[i - 1][j] + 1 // deletion
            )
          );
        }
      }
    }

    return matrix[b.length][a.length];
  }

  /**
   * Clean vendor name by removing contact info and formatting
   * Original: v2.html:861-880
   */
  static cleanVendorName(vendor: string): string {
    if (!vendor) return '';
    let cleaned = vendor;

    // First clean OCR noise
    cleaned = this.cleanOCRNoise(cleaned);

    // If vendor contains field labels, extract the actual value
    const fieldLabelPattern =
      /^(?:Invoice|Order|Receipt|Transaction|Vendor|From|To|Bill|Ship)\s*(?:Number|No\.?|#|ID)?\s*:\s*(.+)/i;
    const match = cleaned.match(fieldLabelPattern);
    if (match) {
      cleaned = match[1];
    }

    return (
      cleaned
        // Remove phone numbers
        .replace(/[\(\[]?\d{3}[\)\]]?[\s\-\.]?\d{3}[\s\-\.]?\d{4}.*$/, '')
        // Remove emails
        .replace(/\S+@\S+\.\S+.*$/, '')
        // Remove URLs
        .replace(/https?:\/\/\S+/gi, '')
        // Remove trailing punctuation
        .replace(/[,\.\s]+$/, '')
        // Remove extra whitespace
        .trim()
    );
  }

  /**
   * Remove common trailing elements from strings
   */
  static removeTrailingElements(text: string): string {
    if (!text) return '';
    return text
      .replace(/[,\.]$/, '') // Trailing punctuation
      .replace(/\s*\(.*?\)\s*$/, '') // Trailing parentheses
      .trim();
  }

  /**
   * Remove trailing dates from invoice numbers
   */
  static removeTrailingDate(text: string): string {
    if (!text) return '';
    return text
      .replace(/\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}.*$/, '')
      .replace(/[:.]$/, '')
      .trim();
  }

  /**
   * Normalize whitespace
   */
  static normalizeWhitespace(text: string): string {
    if (!text) return '';
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Check if text looks like a field label (not actual data)
   */
  static isFieldLabel(text: string): boolean {
    if (!text) return false;
    const labelPatterns = [
      /^(Invoice|Order|Receipt|Transaction|Reference|Claim|Payment|Check)\s*(Number|No\.?|#|ID)?:/i,
      /^(Invoice|Order|Receipt|Transaction|Reference)\s+(Number|No\.?|#|ID)/i,  // "Invoice number XXX"
      /^(Date|Amount|Total|Subtotal|Tax|Due|Paid|Balance):/i,
      /^(From|To|Bill|Ship|Customer|Client|Patient|Account)\s*(To|From|ID|Number)?:/i,
      /^(Page|Email|Phone|Tel|Fax|Website|Address):/i,
    ];

    return labelPatterns.some((pattern) => pattern.test(text));
  }
}
