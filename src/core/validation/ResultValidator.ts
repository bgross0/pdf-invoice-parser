/**
 * Result Validation
 * Validates extracted fields for common issues
 * Original: v2.html:814-859
 */

import { ParseResult, ValidationIssue, ParserConfig } from '../../types';
import { DateNormalizer } from '../../utils';

export class ResultValidator {
  private config: ParserConfig;

  constructor(config: ParserConfig) {
    this.config = config;
  }

  /**
   * Validate extraction results
   */
  validate(results: Omit<ParseResult, 'validation'>): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // Validate date
    if (results.date) {
      this.validateDate(results.date, issues);
    }

    // Validate invoice number
    if (results.invoiceNumber) {
      this.validateInvoiceNumber(results.invoiceNumber, issues);
    }

    // Validate total
    if (results.total !== null && results.total !== undefined) {
      this.validateTotal(results.total, issues);
    }

    // Validate vendor
    if (results.vendor) {
      this.validateVendor(results.vendor, issues);
    }

    return issues;
  }

  /**
   * Validate date field
   */
  private validateDate(dateStr: string, issues: ValidationIssue[]): void {
    const dateObj = DateNormalizer.parse(dateStr);

    if (!dateObj) {
      issues.push({
        field: 'date',
        issue: 'Invalid date format',
        severity: 'error',
      });
      return;
    }

    // Check if date is in the future
    if (dateObj > new Date()) {
      issues.push({
        field: 'date',
        issue: 'Date is in the future',
        severity: 'warning',
      });
    }

    // Check if date is too old
    const minDate = new Date(this.config.thresholds.validation.minDateYear, 0, 1);
    if (dateObj < minDate) {
      issues.push({
        field: 'date',
        issue: `Date seems too old (before ${this.config.thresholds.validation.minDateYear})`,
        severity: 'warning',
      });
    }
  }

  /**
   * Validate invoice number
   */
  private validateInvoiceNumber(
    invoiceNumber: string,
    issues: ValidationIssue[]
  ): void {
    if (invoiceNumber.length < this.config.thresholds.validation.minInvoiceLength) {
      issues.push({
        field: 'invoiceNumber',
        issue: 'Invoice number too short',
        severity: 'warning',
      });
    }

    if (!/[0-9]/.test(invoiceNumber)) {
      issues.push({
        field: 'invoiceNumber',
        issue: 'Invoice number contains no digits',
        severity: 'warning',
      });
    }
  }

  /**
   * Validate total amount
   */
  private validateTotal(total: number, issues: ValidationIssue[]): void {
    if (total < 0) {
      issues.push({
        field: 'total',
        issue: 'Total amount is negative',
        severity: 'error',
      });
    }

    if (total > this.config.thresholds.validation.maxTotalAmount) {
      issues.push({
        field: 'total',
        issue: `Total amount seems unusually high (> $${this.config.thresholds.validation.maxTotalAmount})`,
        severity: 'warning',
      });
    }

    if (total === 0) {
      issues.push({
        field: 'total',
        issue: 'Total amount is zero',
        severity: 'warning',
      });
    }
  }

  /**
   * Validate vendor name
   */
  private validateVendor(vendor: string, issues: ValidationIssue[]): void {
    if (vendor.length < this.config.thresholds.validation.minVendorLength) {
      issues.push({
        field: 'vendor',
        issue: 'Vendor name too short',
        severity: 'warning',
      });
    }

    if (/^\d+$/.test(vendor)) {
      issues.push({
        field: 'vendor',
        issue: 'Vendor name is only numbers',
        severity: 'error',
      });
    }
  }
}
