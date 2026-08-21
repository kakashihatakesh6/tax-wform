'use client';

import React, { useState } from 'react';
import { FileCode, BookOpen, Check, Copy } from 'lucide-react';

export default function CodeGenerator() {
  const [activeTab, setActiveTab] = useState<'docs' | 'typescript' | 'python'>('docs');
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tsCode = `import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';

interface Annotation {
  id: string;
  label: string;
  pageNumber: number;
  bounds: { x: number; y: number; width: number; height: number };
  binding: { path: string; defaultValue?: string };
  formatting: {
    type: 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'ssn' | 'ein';
    align?: 'left' | 'center' | 'right';
    fontSize?: number;
    fontFamily?: string;
    case?: 'upper' | 'lower' | 'none';
    dateFormat?: string;
    roundToWholeNumber?: boolean;
    combSpacing?: { enabled: boolean; charCount: number };
  };
}

// Safely resolve nested paths, e.g. taxpayer.w2s[0].employer.ein
function resolvePath(obj: any, path: string): any {
  if (!path || !obj) return undefined;
  return path
    .replace(/\\[(\\w+)\\]/g, '.$1')
    .replace(/^\\./, '')
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

// Apply format transformations
function formatValue(value: any, formatting: Annotation['formatting']): string {
  if (value === undefined || value === null) return '';
  
  if (formatting.type === 'boolean') {
    return value ? 'X' : '';
  }
  
  let str = String(value);
  
  if (formatting.type === 'currency') {
    const num = parseFloat(str) || 0;
    if (formatting.roundToWholeNumber) {
      return \`\$\${Math.round(num).toLocaleString()}\`;
    }
    return \`\$\${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`;
  }
  
  if (formatting.type === 'ssn') {
    const clean = str.replace(/\\D/g, '');
    if (formatting.combSpacing?.enabled) {
      return clean;
    }
    return clean.length === 9 ? \`\$\${clean.slice(0,3)}-\$\${clean.slice(3,5)}-\$\${clean.slice(5)}\` : str;
  }
  
  if (formatting.type === 'ein') {
    const clean = str.replace(/\\D/g, '');
    if (formatting.combSpacing?.enabled) {
      return clean;
    }
    return clean.length === 9 ? \`\$\${clean.slice(0,2)}-\$\${clean.slice(2)}\` : str;
  }

  if (formatting.type === 'date') {
    try {
      const dateObj = new Date(str);
      if (!isNaN(dateObj.getTime())) {
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        const yyyy = dateObj.getFullYear();
        if (formatting.dateFormat === 'YYYY-MM-DD') {
          str = \`\$\${yyyy}-\$\${mm}-\$\${dd}\`;
        } else if (formatting.dateFormat === 'MMDDYYYY') {
          str = \`\$\${mm}\$\${dd}\$\${yyyy}\`;
        } else {
          str = \`\$\${mm}/\$\${dd}/\$\${yyyy}\`;
        }
      }
    } catch (e) {
      // Safe bypass
    }
  }
  
  if (formatting.case === 'upper') str = str.toUpperCase();
  if (formatting.case === 'lower') str = str.toLowerCase();
  
  return str;
}

async function burnAnnotations(pdfPath: string, specPath: string, dataPath: string, outputPath: string) {
  const pdfBytes = fs.readFileSync(pdfPath);
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  
  for (const ann of spec.annotations) {
    const pageIndex = ann.pageNumber - 1;
    if (pageIndex >= pages.length) continue;
    
    const page = pages[pageIndex];
    const { width: pageWidth, height: pageHeight } = page.getSize();
    
    // Resolve value from nested data set
    const rawVal = resolvePath(data, ann.binding.path) ?? ann.binding.defaultValue ?? '';
    let text = formatValue(rawVal, ann.formatting);
    
    // Translate normalized coordinates (0 to 1) to PDF point coordinates (bottom-left origin)
    const x = ann.bounds.x * pageWidth;
    const y = (1.0 - ann.bounds.y - ann.bounds.height) * pageHeight; 
    const w = ann.bounds.width * pageWidth;
    const h = ann.bounds.height * pageHeight;
    
    const fontSize = ann.formatting.fontSize || 10;
    
    if (ann.formatting.combSpacing?.enabled && ann.formatting.combSpacing.charCount) {
      const charLimit = ann.formatting.combSpacing.charCount;
      const step = w / charLimit;
      const cleanText = text.replace(/\\s/g, ''); // strip spacing for comb alignment
      
      for (let i = 0; i < Math.min(cleanText.length, charLimit); i++) {
        const char = cleanText[i];
        const cx = x + (i * step) + (step - font.widthOfTextAtSize(char, fontSize)) / 2;
        const cy = y + (h - fontSize) / 2;
        page.drawText(char, { x: cx, y: cy, size: fontSize, font, color: rgb(0, 0, 0) });
      }
    } else {
      let drawX = x + 2; // minor horizontal padding
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      
      if (ann.formatting.align === 'center') {
        drawX = x + (w - textWidth) / 2;
      } else if (ann.formatting.align === 'right') {
        drawX = x + w - textWidth - 2;
      }
      
      const drawY = y + (h - fontSize) / 2;
      page.drawText(text, { x: drawX, y: drawY, size: fontSize, font, color: rgb(0, 0, 0) });
    }
  }
  
  const savedBytes = await pdfDoc.save();
  fs.writeFileSync(outputPath, savedBytes);
}
`;

  const pyCode = `import json
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import pypdf

def resolve_path(data, path):
    if not path:
        return None
    parts = path.replace('[', '.').replace(']', '').split('.')
    acc = data
    for part in parts:
        if not part:
            continue
        if isinstance(acc, list):
            try:
                acc = acc[int(part)]
            except (ValueError, IndexError):
                return None
        elif isinstance(acc, dict):
            acc = acc.get(part)
        else:
            return None
    return acc

def format_value(value, formatting):
    if value is None:
        return ""
    
    val_type = formatting.get("type", "text")
    if val_type == "boolean":
        return "X" if value else ""
        
    val_str = str(value)
    
    if val_type == "currency":
        try:
            num = float(val_str)
        except ValueError:
            num = 0.0
        if formatting.get("roundToWholeNumber", False):
            return f"\${round(num):,}"
        return f"\${num:,.2f}"
        
    if val_type in ["ssn", "ein"]:
        clean = "".join(filter(str.isdigit, val_str))
        comb = formatting.get("combSpacing", {})
        if comb.get("enabled", False):
            return clean
        if val_type == "ssn" and len(clean) == 9:
            return f"{clean[:3]}-{clean[3:5]}-{clean[5:]}"
        elif val_type == "ein" and len(clean) == 9:
            return f"{clean[:2]}-{clean[2:]}"
        return clean
        
    if val_type == "date":
        try:
            from datetime import datetime
            for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%Y-%m-%dT%H:%M:%S"):
                try:
                    dt = datetime.strptime(val_str.split('T')[0], fmt)
                    date_format = formatting.get("dateFormat")
                    if date_format == "YYYY-MM-DD":
                        return dt.strftime("%Y-%m-%d")
                    elif date_format == "MMDDYYYY":
                        return dt.strftime("%m%d%Y")
                    else:
                        return dt.strftime("%m/%d/%Y")
                except ValueError:
                    continue
        except Exception:
            pass
            
    if formatting.get("case") == "upper":
        val_str = val_str.upper()
    elif formatting.get("case") == "lower":
        val_str = val_str.lower()
        
    return val_str

def burn_annotations(pdf_template_path, spec_path, data_path, output_path):
    # Load inputs
    with open(spec_path, 'r') as f:
        spec = json.load(f)
    with open(data_path, 'r') as f:
        data = json.load(f)
        
    reader = pypdf.PdfReader(pdf_template_path)
    writer = pypdf.PdfWriter()
    
    # We will write text to a temporary reportlab canvas, overlaying page by page
    for page_idx, page in enumerate(reader.pages):
        # Determine actual page dimensions from template
        page_width = float(page.mediabox.width)
        page_height = float(page.mediabox.height)
        
        # Create temp canvas to overlay text
        temp_pdf_name = f"temp_page_{page_idx}.pdf"
        c = canvas.Canvas(temp_pdf_name, pagesize=(page_width, page_height))
        
        # Filter annotations on this page
        page_ann = [a for a in spec.get("annotations", []) if a.get("pageNumber") == page_idx + 1]
        
        for ann in page_ann:
            bounds = ann["bounds"]
            binding = ann["binding"]
            formatting = ann["formatting"]
            
            raw_val = resolve_path(data, binding["path"])
            if raw_val is None:
                raw_val = binding.get("defaultValue", "")
                
            text = format_value(raw_val, formatting)
            if not text:
                continue
                
            # Translate normalized coords (0-1) to page coordinates (Reportlab: y=0 is bottom)
            x = bounds["x"] * page_width
            y = (1.0 - bounds["y"] - bounds["height"]) * page_height
            w = bounds["width"] * page_width
            h = bounds["height"] * page_height
            
            font_size = formatting.get("fontSize", 10)
            c.setFont("Helvetica", font_size)
            
            # Draw spacing adjustments (Comb structure)
            comb = formatting.get("combSpacing", {})
            if comb.get("enabled", False) and comb.get("charCount"):
                char_limit = comb["charCount"]
                step = w / char_limit
                clean_text = text.replace(" ", "")
                
                for i in range(min(len(clean_text), char_limit)):
                    char = clean_text[i]
                    char_w = c.stringWidth(char, "Helvetica", font_size)
                    cx = x + (i * step) + (step - char_w) / 2
                    cy = y + (h - font_size) / 2
                    c.drawString(cx, cy, char)
            else:
                align = formatting.get("align", "left")
                text_w = c.stringWidth(text, "Helvetica", font_size)
                
                draw_x = x + 2
                if align == "center":
                    draw_x = x + (w - text_w) / 2
                elif align == "right":
                    draw_x = x + w - text_w - 2
                    
                draw_y = y + (h - font_size) / 2
                c.drawString(draw_x, draw_y, text)
                
        c.save()
        
        # Merge overlays
        overlay_reader = pypdf.PdfReader(temp_pdf_name)
        page.merge_page(overlay_reader.pages[0])
        writer.add_page(page)
        
    with open(output_path, "wb") as f_out:
        writer.write(f_out)
`;

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Tabs Headers */}
      <div className="flex border-b border-slate-800 bg-slate-950/80 px-4 pt-3 gap-2">
        <button
          onClick={() => setActiveTab('docs')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-all ${
            activeTab === 'docs'
              ? 'bg-slate-900 text-teal-400 border-t-2 border-teal-500'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Specification Doc
        </button>
        <button
          onClick={() => setActiveTab('typescript')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-all ${
            activeTab === 'typescript'
              ? 'bg-slate-900 text-teal-400 border-t-2 border-teal-500'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
          }`}
        >
          <FileCode className="w-4 h-4" />
          TypeScript (pdf-lib)
        </button>
        <button
          onClick={() => setActiveTab('python')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-all ${
            activeTab === 'python'
              ? 'bg-slate-900 text-teal-400 border-t-2 border-teal-500'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
          }`}
        >
          <FileCode className="w-4 h-4" />
          Python (reportlab)
        </button>
      </div>

      {/* Tabs Content */}
      <div className="flex-1 overflow-y-auto p-5 text-slate-300">
        {activeTab === 'docs' && (
          <div className="space-y-6 max-w-4xl leading-relaxed">
            <div>
              <h2 className="text-xl font-bold text-teal-400 mb-2">Design Decisions & Specification</h2>
              <p className="text-slate-400 text-sm">
                This specification defines how coordinates are mapped, formatted, and bound to taxpayer documents.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <h3 className="font-semibold text-slate-100 mb-2">1. Normalized Coordinates</h3>
                <p className="text-sm text-slate-400">
                  Instead of pixels, box positions use coordinates from <code className="text-teal-500">0.0 to 1.0</code>. 
                  This keeps field bounding boxes perfectly scalable whether rendered on a mobile screen, web browser zoom, 
                  or compiled on a 300 DPI high-resolution PDF canvas.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <h3 className="font-semibold text-slate-100 mb-2">2. Deep Path Referencing</h3>
                <p className="text-sm text-slate-400">
                  Taxpayer structures contain deeply nested properties (like arrays of W-2 items, business records). We resolve these using 
                  standard dot/bracket path queries (e.g., <code className="text-teal-500">taxpayer.w2s[0].employer.ein</code>).
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-slate-100 text-lg">3. Formats & Transformations</h3>
              <ul className="list-disc list-inside space-y-2 text-sm text-slate-400">
                <li><strong className="text-slate-300">SSN & EIN</strong>: Strips formatting on input and applies custom regex masking/dashes.</li>
                <li><strong className="text-slate-300">Currency</strong>: Autodetects numeric conversion, adds thousand separator, and rounds values to whole numbers (as preferred by IRS).</li>
                <li><strong className="text-slate-300">Comb Spacing</strong>: Allocates letters uniformly inside grid spacing, centering characters individually inside the box boundaries.</li>
              </ul>
            </div>
            
            <div className="p-4 bg-teal-950/20 border border-teal-900/50 rounded-lg">
              <h4 className="font-semibold text-teal-400 text-sm mb-1">Enhancement Roadmap (Future Upgrades)</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Add computer-vision assisted box alignment (auto-detect field bounds from PDF vectors), support multi-conditional paths 
                (if filing status is single, map to box X, else map to box Y), and batch validation checks against IRS parsing guidelines.
              </p>
            </div>
          </div>
        )}

        {(activeTab === 'typescript' || activeTab === 'python') && (
          <div className="relative h-full flex flex-col">
            <div className="absolute right-2 top-2 z-10">
              <button
                onClick={() => handleCopy(activeTab === 'typescript' ? tsCode : pyCode)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
            <pre className="flex-1 bg-slate-950 p-4 rounded-lg overflow-x-auto font-mono text-xs text-teal-300 border border-slate-850 leading-relaxed">
              <code>{activeTab === 'typescript' ? tsCode : pyCode}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
