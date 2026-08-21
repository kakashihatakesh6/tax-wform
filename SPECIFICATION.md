# Tax Form Annotation Specification (Instead Box Annotator Standard)

This specification defines a platform-independent JSON-based metadata standard for annotating fields and boxes on U.S. tax forms (e.g., Form W-9, Form 1040, Form 1099). It allows taxpayer JSON payloads with deeply nested data to be mapped, formatted, and printed onto vector/raster templates at runtime.

---

## 1. Core Principles

### A. Normalized Coordinates (Resolution Independence)
Positioning elements on PDF documents often depends on specific DPI settings, point scales, or pixel values (e.g., standard PDF page is 612x792 points at 72 points/inch).
To ensure annotations scale perfectly across web-based canvases, high-resolution rendering pipelines, and mobile viewports, the specification uses **normalized coordinates** bounded from `0.0` to `1.0`:
- **`x`**: Horizontal offset from the left edge of the page.
- **`y`**: Vertical offset from the top edge of the page.
- **`width`**: Width of the bounding box relative to page width.
- **`height`**: Height of the bounding box relative to page height.

*Note: Translation to actual page points/pixels is computed at render time:*
$$\text{Point } X = x \times \text{Page Width}$$
$$\text{Point } Y = (1.0 - y - \text{height}) \times \text{Page Height} \quad \text{(assuming PDF bottom-left origin)}$$

### B. Deep Path Referencing (JSON Path Resolution)
Taxpayer structures contain deeply nested properties, collections of income items, and sub-documents. The specification maps boxes to values using dot and bracket notation (similar to Lodash/JSONPath):
- Dot notation: `taxpayer.legalName`
- Array notation: `taxpayer.w2s[0].employer.ein`
- Deep lookup: `taxpayer.financials.wages`

### C. Formatting and Transformations
U.S. tax forms require distinct field-specific representations. The format layer handles clean conversions:
- **Case Formatting**: Automatic conversion to `UPPERCASE` (strongly preferred by the IRS for scanning readability) or `lowercase`.
- **Currency**: Prefixes `$`, adds thousands separators, and optionally rounds to the nearest dollar (IRS guideline).
- **Date Formatting**: Normalizes ISO or native date strings into common structures like `MM/DD/YYYY`, `YYYY-MM-DD`, or `MMDDYYYY`.
- **Masks (SSN & EIN)**: Strips non-digit characters and inserts correct hyphen masks (`XXX-XX-XXXX` or `XX-XXXXXXX`).
- **Boolean Checkboxes**: Evaluates to `X` (or custom checkmarks) when true, and leaves empty when false.

### D. Grid Comb Spacing
Many IRS form fields (such as SSN, EIN, or ZIP codes) have physical boxed grids where each character must be typed into a dedicated box.
- The rendering engine divides the bounding box width by the `charCount`.
- It strips space delimiters and centers each character inside its individual sub-grid cell.

---

## 2. Specification Data Structure (Schema)

The JSON structure of a single box annotation is defined below:

```json
{
  "id": "w9_ssn",
  "label": "Social Security No",
  "pageNumber": 1,
  "bounds": {
    "x": 0.052,
    "y": 0.523,
    "width": 0.328,
    "height": 0.03
  },
  "binding": {
    "path": "taxpayer.ssn",
    "defaultValue": ""
  },
  "formatting": {
    "type": "ssn",
    "align": "left",
    "fontSize": 12,
    "fontFamily": "Helvetica",
    "case": "none",
    "combSpacing": {
      "enabled": true,
      "charCount": 9
    }
  }
}
```

---

## 3. Data Structure Classes

### TypeScript
```typescript
export interface Bounds {
  x: number;      // 0.0 to 1.0
  y: number;      // 0.0 to 1.0
  width: number;  // 0.0 to 1.0
  height: number; // 0.0 to 1.0
}

export interface CombSpacing {
  enabled: boolean;
  charCount: number;
}

export interface Formatting {
  type: 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'ssn' | 'ein';
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  fontFamily?: string;
  case?: 'upper' | 'lower' | 'none';
  dateFormat?: string; // e.g., 'MM/DD/YYYY', 'YYYY-MM-DD', 'MMDDYYYY'
  roundToWholeNumber?: boolean;
  combSpacing?: CombSpacing;
}

export interface Binding {
  path: string; // e.g., 'taxpayer.w2s[0].employer.ein'
  defaultValue?: string;
}

export interface Annotation {
  id: string;
  label: string;
  pageNumber: number;
  bounds: Bounds;
  binding: Binding;
  formatting: Formatting;
}

export interface FormSpecification {
  formMetadata: {
    id: string;
    name: string;
    version: string;
    originalPageSize: { width: number; height: number };
  };
  annotations: Annotation[];
}
```

### Python
```python
from dataclasses import dataclass, field
from typing import Optional, List, Literal

@dataclass
class Bounds:
    x: float
    y: float
    width: float
    height: float

@dataclass
class CombSpacing:
    enabled: bool
    charCount: int

@dataclass
class Formatting:
    type: Literal['text', 'number', 'currency', 'date', 'boolean', 'ssn', 'ein']
    align: Optional[Literal['left', 'center', 'right']] = 'left'
    fontSize: Optional[int] = 10
    fontFamily: Optional[str] = 'Helvetica'
    case: Optional[Literal['upper', 'lower', 'none']] = 'none'
    dateFormat: Optional[str] = 'MM/DD/YYYY'
    roundToWholeNumber: Optional[bool] = False
    combSpacing: Optional[CombSpacing] = None

@dataclass
class Binding:
    path: str
    defaultValue: Optional[str] = ""

@dataclass
class Annotation:
    id: str
    label: str
    pageNumber: int
    bounds: Bounds
    binding: Binding
    formatting: Formatting

@dataclass
class FormMetadata:
    id: str
    name: str
    version: str
    originalPageSize: dict

@dataclass
class FormSpecification:
    formMetadata: FormMetadata
    annotations: List[Annotation]
```

---

## 4. Future Enhancements

1. **Auto-box Fitting (OCR/CV)**: Integrate OpenCV or PDF parsing to auto-detect boundary coordinates of empty lines and checkmark boxes on official forms.
2. **Conditional Rendering Expressions**: Support logical conditions in paths (e.g. binding paths resolving to `taxpayer.filingStatus == 'married_joint' ? taxpayer.spouse.firstName : ''`).
3. **Multi-page Spanning Tables**: Handle dynamic arrays (like a table of capital gains transactions) by generating and spacing rows dynamically at runtime using repeat configurations.
