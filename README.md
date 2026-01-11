# PDF Invoice Parser v3.0

A production-ready, TypeScript-based PDF invoice parser with multi-provider OCR support. Extracts vendor, invoice number, date, and total amount from invoices with high accuracy.

## 🚀 Features

- ✅ **Multi-Strategy Extraction** - Uses multiple algorithms per field with confidence scoring
- ✅ **OCR Support** - Handles scanned documents via Tesseract.js, OCR.space, or Azure
- ✅ **Client-Side Processing** - All PDF parsing happens in the browser (privacy-first)
- ✅ **TypeScript** - Fully typed with comprehensive interfaces
- ✅ **Modular Architecture** - Clean separation of concerns, easy to extend
- ✅ **Zero Runtime Dependencies** - Except PDF.js and optional OCR providers
- ✅ **Configurable** - All patterns and scoring thresholds externalized

## 📦 Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Start development server
npm run serve
```

## 🎯 Quick Start

### Basic Usage (Digital PDFs)

```typescript
import { PDFParser, DEFAULT_STRATEGIES } from './src/index';
import * as pdfjsLib from 'pdfjs-dist';

// Initialize parser
const parser = new PDFParser(DEFAULT_STRATEGIES);

// Load PDF
const pdf = await pdfjsLib.getDocument(pdfData).promise;

// Parse
const result = await parser.parse(pdf);

console.log(result);
// {
//   vendor: "ABC Company LLC",
//   invoiceNumber: "INV-12345",
//   date: "01/15/2024",
//   total: 1250.50,
//   confidence: { vendor: 0.9, invoiceNumber: 0.95, ... },
//   validation: [],
//   debug: [...]
// }
```

### With OCR (Scanned Documents)

```typescript
import { OCRManager, TesseractProvider, OCRSpaceProvider } from './src/index';

// Setup OCR with fallback chain
const tesseract = new TesseractProvider('eng');
const ocrSpace = new OCRSpaceProvider('YOUR_API_KEY');

const ocrManager = new OCRManager({
  providers: [tesseract, ocrSpace],  // Tries Tesseract first, falls back to OCR.space
  minConfidence: 0.7
});

// Process scanned image
const ocrResult = await ocrManager.processImage(imageData);
console.log(ocrResult.text);
```

## 🏗️ Architecture

### Project Structure

```
src/
├── types/              # TypeScript definitions
├── config/             # Pattern & scoring configuration
│   ├── patterns.ts     # Regex patterns for extraction
│   ├── scoring.ts      # Confidence score values
│   └── thresholds.ts   # Magic numbers (now named constants!)
├── core/
│   ├── parser/         # PDF parsing logic
│   │   ├── PDFExtractor.ts
│   │   ├── StructureAnalyzer.ts
│   │   ├── FieldExtractor.ts
│   │   └── PDFParser.ts
│   ├── strategies/     # Extraction strategies
│   │   ├── VendorStrategies.ts
│   │   ├── InvoiceStrategies.ts
│   │   ├── DateStrategies.ts
│   │   └── TotalStrategies.ts
│   ├── ocr/            # OCR providers
│   │   ├── TesseractProvider.ts     # Free, unlimited, client-side
│   │   ├── OCRSpaceProvider.ts      # 25k/month free
│   │   └── AzureProvider.ts         # 5k/month free
│   └── validation/     # Result validation
└── utils/              # Utility functions
    ├── DateNormalizer.ts
    └── TextCleaner.ts
```

### How It Works

1. **PDFExtractor** - Extracts text with positioning from PDF using PDF.js
2. **StructureAnalyzer** - Groups text into lines and blocks based on spatial relationships
3. **FieldExtractor** - Runs multiple strategies per field, scores candidates, selects best
4. **ResultValidator** - Validates extracted data for common issues
5. **Post-Processing** - Cleans vendor names, handles edge cases

## 🎨 Extraction Strategies

### Vendor Detection
- `vendorByExplicitLabel` (90 pts) - "Vendor:", "From:", etc.
- `vendorByBusinessSuffix` (90 pts) - "ABC Corp LLC", "XYZ Inc"
- `vendorByCapitalization` (70 pts) - Title Case company names
- `vendorByIsolation` (45 pts) - Single line at top of page

### Invoice Number Detection
- `invoiceByExplicitLabel` (95 pts) - "Invoice #:", "Inv No:", etc.
- `invoiceByPattern` (70 pts) - Common patterns (XX-12345, A12345, etc.)
- `invoiceByPosition` (60 pts) - Top-right position heuristic

### Date Detection
- `dateByLabel` (90 pts) - "Date:", "Invoice Date:", etc.
- `dateByMultipleFormats` (80-85 pts) - MM/DD/YYYY, Jan 1 2024, etc.
- `dateByContext` (75 pts) - Near "issued", "payment", etc.

### Total Amount Detection
- `totalByExplicitLabel` (85-95 pts) - "Total:", "Amount Due:", etc.
- `totalByPosition` (40-70 pts) - Amounts in bottom of document
- `totalByLargestAmount` (45-75 pts) - Largest dollar amount with bonuses

## 📊 OCR Providers Comparison

| Provider | Free Tier | Accuracy | Speed | Best For |
|----------|-----------|----------|-------|----------|
| **Tesseract.js** | Unlimited | 90-95% | Medium | Digital scans, privacy-sensitive |
| **OCR.space** | 25k/month | 95-97% | Fast | High volume |
| **Azure Vision** | 5k/month | 98-99% | Fast | High accuracy needs |

**Recommended Setup:**
```typescript
const ocrManager = new OCRManager({
  providers: [
    new TesseractProvider(),      // Try free first
    new OCRSpaceProvider(apiKey), // Fallback to better accuracy
    new AzureProvider(apiKey, endpoint) // Last resort for difficult docs
  ],
  minConfidence: 0.7
});
```

## ⚙️ Configuration

All extraction patterns and scoring are configurable:

```typescript
import { DEFAULT_CONFIG } from './src/config';

// Modify patterns
DEFAULT_CONFIG.patterns.vendor.explicitLabels.push(
  /My Custom Pattern/i
);

// Adjust scores
DEFAULT_CONFIG.scoring.vendor.explicitLabel = 95;

// Change thresholds
DEFAULT_CONFIG.thresholds.positioning.topThreshold = 0.25;
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## 🔧 Development

```bash
# Install dependencies
npm install

# Start TypeScript watch
npm run watch

# Serve locally
npm run serve

# Lint code
npm run lint

# Build production bundle
npm run build
```

## 📝 Migration from v2.html

If you're migrating from the old v2.html:

**Before (v2.html):**
```javascript
const parser = new FixedRobustParser();
const results = await parser.parse(pdf);
```

**After (v3):**
```typescript
import { PDFParser, DEFAULT_STRATEGIES } from './dist/bundle.js';

const parser = new PDFParser(DEFAULT_STRATEGIES);
const results = await parser.parse(pdf);
```

**Key Improvements:**
- ✅ All magic numbers now named constants
- ✅ Configuration externalized
- ✅ Proper error handling with typed errors
- ✅ No more `as any` casts (TypeScript strict mode)
- ✅ Modular architecture - easy to test and extend
- ✅ OCR support for scanned documents
- ✅ Modern build system

## 🎯 Next Steps / TODO

- [ ] Add table detection for line item extraction
- [ ] Support multi-currency (EUR, GBP, etc.)
- [ ] Machine learning for pattern scoring
- [ ] Vendor database matching
- [ ] Email integration (process attachments)
- [ ] Batch processing API
- [ ] Odoo module wrapper

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! The codebase is now actually maintainable. 😄

## 🔗 Related

- Original v1/v2 implementations: `v1.html`, `v2.html`
- Test runner: `test-runner.html`
- Debug analyzer: `pdf-content-analyzer.html`

---

**Built with love and TypeScript** ❤️

*No more "steaming pile of shit" code - this is production-ready!*
