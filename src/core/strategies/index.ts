/**
 * Extraction strategies export
 * Provides default strategy map for parser
 */

import { StrategyMap } from '../../types';
import * as VendorStrategies from './VendorStrategies';
import * as InvoiceStrategies from './InvoiceStrategies';
import * as DateStrategies from './DateStrategies';
import * as TotalStrategies from './TotalStrategies';

/**
 * Default strategy map
 * Maps each field to its extraction strategies
 */
export const DEFAULT_STRATEGIES: StrategyMap = {
  vendor: [
    VendorStrategies.vendorByExplicitLabel,
    VendorStrategies.vendorByBusinessSuffix,
    VendorStrategies.vendorByCapitalization,
    VendorStrategies.vendorByIsolation,
    VendorStrategies.vendorByFontSize,
  ],

  invoiceNumber: [
    InvoiceStrategies.invoiceByExplicitLabel,
    InvoiceStrategies.invoiceByPattern,
    InvoiceStrategies.invoiceByPosition,
  ],

  date: [
    DateStrategies.dateByLabel,
    DateStrategies.dateByMultipleFormats,
    DateStrategies.dateByContext,
  ],

  total: [
    TotalStrategies.totalByExplicitLabel,
    TotalStrategies.totalByPosition,
    TotalStrategies.totalByLargestAmount,
    TotalStrategies.totalByLineItems,
  ],
};

// Export all strategies for custom usage
export * as VendorStrategies from './VendorStrategies';
export * as InvoiceStrategies from './InvoiceStrategies';
export * as DateStrategies from './DateStrategies';
export * as TotalStrategies from './TotalStrategies';
