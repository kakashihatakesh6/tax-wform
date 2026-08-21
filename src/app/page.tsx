'use client';

import React, { useState, useEffect } from 'react';
import FormCanvas from '../components/FormCanvas';
import JSONPayloadEditor from '../components/JSONPayloadEditor';
import InspectorSidebar from '../components/InspectorSidebar';
import CodeGenerator from '../components/CodeGenerator';
import { extractPaths, resolvePath } from '../utils/pathResolver';
import { Layers, FileJson, FileText, Download, Upload, HelpCircle, Code } from 'lucide-react';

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

// Pre-defined taxpayer dataset for both forms
const initialW9Data = {
  taxpayer: {
    legalName: "Nikhil Agarwal",
    businessName: "Agarwal Tech Consulting LLC",
    isSoleProprietor: true,
    isCCorporation: false,
    address: "456 Main St, Apt 2B",
    location: {
      city: "Boston, MA",
      zip: "02108"
    },
    ssn: "123456789",
    date: "21-08-2026",
    ein: "123456789"
  }
};

const initial1040Data = {
  taxpayer: {
    firstName: "Nikhil",
    lastName: "Agarwal",
    ssn: "987654321",
    filingStatus: "single",
    address: "789 Pine Ave",
    location: {
      city: "San Francisco, CA",
      zip: "94103"
    },
    financials: {
      wages: 185200.00,
      interest: 2350.40,
      dividends: 920.00,
      totalIncome: 188470.40,
      agi: 188470.40
    },
    date: "21-08-2026"
  }
};

// Default pre-loaded annotations for W-9
const defaultW9Annotations: Annotation[] = [
  {
    id: "w9_name",
    label: "Legal Name",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.13, width: 0.588, height: 0.02 },
    binding: { path: "taxpayer.legalName" },
    formatting: { type: "text", align: "left", fontSize: 10, case: "upper" }
  },
  {
    id: "w9_biz_name",
    label: "Business Name",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.173, width: 0.588, height: 0.02 },
    binding: { path: "taxpayer.businessName" },
    formatting: { type: "text", align: "left", fontSize: 10 }
  },
  {
    id: "w9_class_sole",
    label: "Sole Proprietor Chk",
    pageNumber: 1,
    bounds: { x: 0.052, y: 0.233, width: 0.015, height: 0.011 },
    binding: { path: "taxpayer.isSoleProprietor" },
    formatting: { type: "boolean" }
  },
  {
    id: "w9_address",
    label: "Street Address",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.327, width: 0.588, height: 0.02 },
    binding: { path: "taxpayer.address" },
    formatting: { type: "text", align: "left", fontSize: 10 }
  },
  {
    id: "w9_city_state",
    label: "City & ZIP",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.39, width: 0.588, height: 0.02 },
    binding: { path: "taxpayer.location.city" },
    formatting: { type: "text", align: "left", fontSize: 10 }
  },
  {
    id: "w9_ssn",
    label: "Social Security No",
    pageNumber: 1,
    bounds: { x: 0.052, y: 0.523, width: 0.356, height: 0.03 },
    binding: { path: "taxpayer.ssn" },
    formatting: {
      type: "ssn",
      fontSize: 12,
      combSpacing: { enabled: true, charCount: 9 }
    }
  },
  {
    id: "w9_ein",
    label: "Employer Id No",
    pageNumber: 1,
    bounds: { x: 0.573, y: 0.523, width: 0.344, height: 0.03 },
    binding: { path: "taxpayer.ein" },
    formatting: {
      type: "ein",
      fontSize: 12,
      combSpacing: { enabled: true, charCount: 9 }
    }
  }
];

// Default pre-loaded annotations for 1040
const default1040Annotations: Annotation[] = [
  {
    id: "f1040_first_name",
    label: "First Name",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.163, width: 0.463, height: 0.022 },
    binding: { path: "taxpayer.firstName" },
    formatting: { type: "text", align: "left", fontSize: 10, case: "upper" }
  },
  {
    id: "f1040_last_name",
    label: "Last Name",
    pageNumber: 1,
    bounds: { x: 0.505, y: 0.163, width: 0.198, height: 0.022 },
    binding: { path: "taxpayer.lastName" },
    formatting: { type: "text", align: "left", fontSize: 10, case: "upper" }
  },
  {
    id: "f1040_ssn",
    label: "SSN Field",
    pageNumber: 1,
    bounds: { x: 0.725, y: 0.163, width: 0.235, height: 0.022 },
    binding: { path: "taxpayer.ssn" },
    formatting: { type: "ssn", align: "center", fontSize: 10 }
  },
  {
    id: "f1040_address",
    label: "Address Line",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.213, width: 0.923, height: 0.022 },
    binding: { path: "taxpayer.address" },
    formatting: { type: "text", align: "left", fontSize: 10 }
  },
  {
    id: "f1040_city_state",
    label: "City State ZIP",
    pageNumber: 1,
    bounds: { x: 0.036, y: 0.264, width: 0.923, height: 0.022 },
    binding: { path: "taxpayer.location.city" },
    formatting: { type: "text", align: "left", fontSize: 10 }
  },
  {
    id: "f1040_wages",
    label: "1a Wages",
    pageNumber: 1,
    bounds: { x: 0.738, y: 0.395, width: 0.222, height: 0.034 },
    binding: { path: "taxpayer.financials.wages" },
    formatting: { type: "currency", align: "right", fontSize: 9, roundToWholeNumber: true }
  },
  {
    id: "f1040_interest",
    label: "2b Interest",
    pageNumber: 1,
    bounds: { x: 0.738, y: 0.447, width: 0.222, height: 0.034 },
    binding: { path: "taxpayer.financials.interest" },
    formatting: { type: "currency", align: "right", fontSize: 9, roundToWholeNumber: true }
  },
  {
    id: "f1040_total_income",
    label: "Total Income",
    pageNumber: 1,
    bounds: { x: 0.738, y: 0.549, width: 0.222, height: 0.034 },
    binding: { path: "taxpayer.financials.totalIncome" },
    formatting: { type: "currency", align: "right", fontSize: 9, roundToWholeNumber: true }
  }
];

export default function Home() {
  const [template, setTemplate] = useState<'w9' | 'f1040'>('w9');
  const [jsonData, setJsonData] = useState<any>(initialW9Data);
  const [annotations, setAnnotations] = useState<Annotation[]>(defaultW9Annotations);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // Right layout tabs: 'editor' (JSON payload) or 'code' (Dev Spec)
  const [activeRightTab, setActiveRightTab] = useState<'editor' | 'code'>('editor');
  const [availablePaths, setAvailablePaths] = useState<string[]>([]);

  // Switch template configs
  const handleTemplateChange = (newTemp: 'w9' | 'f1040') => {
    setTemplate(newTemp);
    setSelectedId(null);
    if (newTemp === 'w9') {
      setJsonData(initialW9Data);
      setAnnotations(defaultW9Annotations);
    } else {
      setJsonData(initial1040Data);
      setAnnotations(default1040Annotations);
    }
  };

  // Re-extract paths whenever json edits happen to sync autocomplete options
  useEffect(() => {
    try {
      const paths = extractPaths(jsonData).map(p => p.path);
      setAvailablePaths(paths);
    } catch (e) {
      // safe bypass
    }
  }, [jsonData]);

  const handleAddAnnotation = (newAnn: Annotation) => {
    setAnnotations([...annotations, newAnn]);
  };

  const handleUpdateAnnotation = (updated: Annotation) => {
    setAnnotations(annotations.map((ann) => (ann.id === updated.id ? updated : ann)));
  };

  const handleDeleteAnnotation = (id: string) => {
    setAnnotations(annotations.filter((ann) => ann.id !== id));
    setSelectedId(null);
  };

  // Export specification mapping JSON file
  const handleExport = () => {
    const specPayload = {
      formMetadata: {
        id: template === 'w9' ? 'irs_w9' : 'irs_1040',
        name: template === 'w9' ? 'Request for Taxpayer Identification' : 'Individual Income Tax Return',
        version: '2025',
        originalPageSize: { width: 612, height: 792 } // standard points (8.5x11 inches)
      },
      annotations: annotations.map(({ id, label, pageNumber, bounds, binding, formatting }) => ({
        id,
        label,
        pageNumber,
        bounds,
        binding,
        formatting
      }))
    };

    const blob = new Blob([JSON.stringify(specPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template}_annotations_spec.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Safe path resolving + format application helper for PDF/Word export
  const getRenderValue = (ann: Annotation): string => {
    const rawValue = resolvePath(jsonData, ann.binding.path) ?? ann.binding.defaultValue ?? '';
    if (ann.formatting.type === 'boolean') {
      return rawValue ? 'X' : '';
    }
    
    let str = String(rawValue);

    if (ann.formatting.type === 'currency') {
      const num = parseFloat(str) || 0;
      if (ann.formatting.roundToWholeNumber) {
        return `$${Math.round(num).toLocaleString()}`;
      }
      return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    if (ann.formatting.type === 'ssn') {
      const clean = str.replace(/\D/g, '');
      if (ann.formatting.combSpacing?.enabled) {
        return clean;
      }
      return clean.length === 9 ? `${clean.slice(0, 3)}-${clean.slice(3, 5)}-${clean.slice(5)}` : str;
    }

    if (ann.formatting.type === 'ein') {
      const clean = str.replace(/\D/g, '');
      if (ann.formatting.combSpacing?.enabled) {
        return clean;
      }
      return clean.length === 9 ? `${clean.slice(0, 2)}-${clean.slice(2)}` : str;
    }

    if (ann.formatting.type === 'date') {
      try {
        const dateObj = new Date(str);
        if (!isNaN(dateObj.getTime())) {
          const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
          const dd = String(dateObj.getDate()).padStart(2, '0');
          const yyyy = dateObj.getFullYear();
          if (ann.formatting.dateFormat === 'YYYY-MM-DD') {
            str = `${yyyy}-${mm}-${dd}`;
          } else if (ann.formatting.dateFormat === 'MMDDYYYY') {
            str = `${mm}${dd}${yyyy}`;
          } else {
            str = `${mm}/${dd}/${yyyy}`;
          }
        }
      } catch (e) {
        // Fall back to original string
      }
    }

    if (ann.formatting.case === 'upper') str = str.toUpperCase();
    if (ann.formatting.case === 'lower') str = str.toLowerCase();

    return str;
  };

  // Compile filled SVG and download it as high-fidelity PDF
  const handleSavePDF = () => {
    const svgElement = document.getElementById('tax-form-svg');
    if (!svgElement) return;

    const svgClone = svgElement.cloneNode(true) as SVGElement;

    // Add a CSS block to style fonts inside the SVG
    const styleNode = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleNode.textContent = `
      text {
        font-family: monospace, Courier, sans-serif;
        font-weight: bold;
      }
    `;
    svgClone.appendChild(styleNode);

    // Render annotations directly onto the cloned SVG as native vector texts
    annotations.forEach((ann) => {
      const value = getRenderValue(ann);
      if (!value) return;

      const bounds = ann.bounds;
      const x = bounds.x * 680;
      const y = bounds.y * 880;
      const width = bounds.width * 680;
      const height = bounds.height * 880;

      if (ann.formatting.combSpacing?.enabled) {
        const cleanText = value.replace(/[^a-zA-Z0-9]/g, '');
        const chars = cleanText.split('');
        const charCount = ann.formatting.combSpacing.charCount;

        for (let i = 0; i < charCount; i++) {
          const char = chars[i];
          if (!char) break;

          let charX = 0;
          let charY = y + height / 2 + 4;

          if (template === 'w9' && ann.formatting.type === 'ssn') {
            charX = 35 + i * 25 + (i >= 3 ? 10 : 0) + (i >= 5 ? 10 : 0) + 11;
            charY = 478;
          } else if (template === 'w9' && ann.formatting.type === 'ein') {
            charX = 390 + i * 25 + (i >= 2 ? 12 : 0) + 11;
            charY = 478;
          } else {
            const colWidth = width / charCount;
            charX = x + i * colWidth + colWidth / 2;
          }

          const textNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          textNode.setAttribute('x', String(charX));
          textNode.setAttribute('y', String(charY));
          textNode.setAttribute('text-anchor', 'middle');
          textNode.setAttribute('font-size', String(ann.formatting.fontSize || 12));
          textNode.setAttribute('fill', '#0f172a');
          textNode.textContent = char;
          svgClone.appendChild(textNode);
        }
      } else {
        const textNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        
        let textX = x;
        const textY = y + height / 2 + 3;

        if (ann.formatting.align === 'center') {
          textX = x + width / 2;
          textNode.setAttribute('text-anchor', 'middle');
        } else if (ann.formatting.align === 'right') {
          textX = x + width - 2;
          textNode.setAttribute('text-anchor', 'end');
        } else {
          textX = x + 2;
          textNode.setAttribute('text-anchor', 'start');
        }

        textNode.setAttribute('x', String(textX));
        textNode.setAttribute('y', String(textY));
        textNode.setAttribute('font-size', String(ann.formatting.fontSize || 10));
        textNode.setAttribute('fill', '#0f172a');
        textNode.textContent = value;
        svgClone.appendChild(textNode);
      }
    });

    const svgString = new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 680 * 2; // High resolution rendering
      canvas.height = 880 * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0);

      import('jspdf').then(({ jsPDF }) => {
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'pt',
          format: [612, 792]
        });

        pdf.addImage(imgData, 'JPEG', 0, 0, 612, 792);
        pdf.save(`${template === 'w9' ? 'w9' : '1040'}_filled.pdf`);
        URL.revokeObjectURL(url);
      });
    };
    image.src = url;
  };

  // Compile filled SVG and download it as native Word document (.doc) containing the visual filled form with editable text layers
  const handleSaveWord = () => {
    const svgElement = document.getElementById('tax-form-svg');
    if (!svgElement) return;

    // Serialize the clean SVG (without annotations overlay) to a Data URL
    const svgString = new XMLSerializer().serializeToString(svgElement);
    const svgBase64 = btoa(unescape(encodeURIComponent(svgString)));
    const svgDataUrl = 'data:image/svg+xml;base64,' + svgBase64;

    // Render annotations as absolute-positioned editable text layers
    const overlayHtml = annotations.map((ann) => {
      const value = getRenderValue(ann);
      if (!value) return '';

      const bounds = ann.bounds;
      const x = bounds.x * 680;
      const y = bounds.y * 880;
      const width = bounds.width * 680;
      const height = bounds.height * 880;

      if (ann.formatting.combSpacing?.enabled) {
        const cleanText = value.replace(/[^a-zA-Z0-9]/g, '');
        const chars = cleanText.split('');
        const charCount = ann.formatting.combSpacing.charCount;
        let charHtml = '';

        for (let i = 0; i < charCount; i++) {
          const char = chars[i];
          if (!char) break;

          let charX = 0;
          let charY = y + height / 2 - 7; // alignment offset

          if (template === 'w9' && ann.formatting.type === 'ssn') {
            charX = 35 + i * 25 + (i >= 3 ? 10 : 0) + (i >= 5 ? 10 : 0) + 7;
            charY = 460 + 5;
          } else if (template === 'w9' && ann.formatting.type === 'ein') {
            charX = 390 + i * 25 + (i >= 2 ? 12 : 0) + 7;
            charY = 460 + 5;
          } else {
            const colWidth = width / charCount;
            charX = x + i * colWidth + (colWidth - 8) / 2;
          }

          charHtml += `
            <div style="position: absolute; left: ${charX}px; top: ${charY}px; width: 16px; height: 22px; font-family: 'Courier New', monospace; font-size: ${ann.formatting.fontSize || 12}px; font-weight: bold; color: #0f172a; text-align: center; z-index: 2;">
              ${char}
            </div>
          `;
        }
        return charHtml;
      } else {
        // Standard text
        let alignStyle = 'text-align: left;';
        if (ann.formatting.align === 'center') {
          alignStyle = 'text-align: center;';
        } else if (ann.formatting.align === 'right') {
          alignStyle = 'text-align: right;';
        }

        return `
          <div style="position: absolute; left: ${x}px; top: ${y + 2}px; width: ${width}px; height: ${height}px; font-family: monospace; font-size: ${ann.formatting.fontSize || 10}px; font-weight: bold; color: #0f172a; ${alignStyle} z-index: 2; overflow: hidden; white-space: nowrap;">
            ${value}
          </div>
        `;
      }
    }).join('');

    const wordContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>Instead Tax Form Export</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page {
            size: 612pt 792pt;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 0;
            background-color: #ffffff;
          }
        </style>
      </head>
      <body>
        <div style="position: relative; width: 680px; height: 880px; margin: 0 auto; page-break-after: always;">
          <!-- Background Vector Form Image -->
          <img src="${svgDataUrl}" style="position: absolute; left: 0; top: 0; width: 680px; height: 880px; z-index: 1;" />
          
          <!-- Editable Text Overlay Fields -->
          ${overlayHtml}
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + wordContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template === 'w9' ? 'w9' : '1040'}_filled.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Import custom configurations JSON file
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && Array.isArray(parsed.annotations)) {
          setAnnotations(parsed.annotations);
          setSelectedId(null);
          alert('Annotations specification imported successfully!');
        } else {
          alert('Invalid specification format. Could not locate annotations array.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const selectedAnnotation = annotations.find((ann) => ann.id === selectedId) || null;

  return (
    <main className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Premium Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-teal-500/20">
            I
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-100 leading-none">Instead Form Engine</h1>
            <span className="text-[10px] text-slate-450 font-semibold tracking-wider uppercase">Tax Box Annotator Spec</span>
          </div>
        </div>

        {/* Template selections */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => handleTemplateChange('w9')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              template === 'w9'
                ? 'bg-slate-850 text-teal-400 border border-slate-800 shadow-inner'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Form W-9
          </button>
          <button
            onClick={() => handleTemplateChange('f1040')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              template === 'f1040'
                ? 'bg-slate-850 text-teal-400 border border-slate-800 shadow-inner'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Form 1040
          </button>
        </div>

        {/* Config Utilities */}
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5" />
            Import Spec
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold transition"
            title="Export Layout Specifications Mapping JSON"
          >
            <Download className="w-3.5 h-3.5" />
            Export Spec
          </button>
          <button
            onClick={handleSavePDF}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold transition"
            title="Save Filled Tax Form as PDF"
          >
            <FileText className="w-3.5 h-3.5 text-teal-400" />
            Save PDF
          </button>
          <button
            onClick={handleSaveWord}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 hover:scale-102 active:scale-98 transition"
            title="Save Compiled Taxpayer Profile as Word Document"
          >
            <FileText className="w-3.5 h-3.5" />
            Save Word
          </button>
        </div>
      </header>

      {/* Workspace Panel */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left pane: Annotation Tree Directory */}
        <aside className="w-64 border-r border-slate-800 bg-slate-900/40 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-300">Fields Tree</span>
            </div>
            <span className="text-[10px] font-mono bg-slate-850 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800">
              {annotations.length} boxes
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {annotations.length === 0 ? (
              <div className="text-center py-12 text-slate-500 space-y-2">
                <HelpCircle className="w-8 h-8 mx-auto text-slate-650" />
                <p className="text-xs">No boxes defined.</p>
                <p className="text-[10px] text-slate-600">Click & drag on the form canvas to draw a box.</p>
              </div>
            ) : (
              annotations.map((ann) => {
                const isSelected = selectedId === ann.id;
                return (
                  <div
                    key={ann.id}
                    onClick={() => setSelectedId(ann.id)}
                    className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-950/20 border-teal-500/50 text-teal-400'
                        : 'bg-slate-900/30 border-slate-850 hover:bg-slate-900/60 hover:border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between font-medium text-xs">
                      <span className="truncate pr-1">{ann.label}</span>
                      <span className="text-[9px] font-mono text-slate-500 uppercase">{ann.formatting.type}</span>
                    </div>
                    {ann.binding.path && (
                      <div className="text-[9px] font-mono text-slate-500 mt-1 truncate">
                        {ann.binding.path}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Center pane: Interactive Bounding Canvas */}
        <section className="flex-1 overflow-hidden flex flex-col p-4 bg-slate-950">
          <div className="flex-1 min-h-0 relative">
            <FormCanvas
              template={template}
              annotations={annotations}
              onAddAnnotation={handleAddAnnotation}
              onUpdateAnnotation={handleUpdateAnnotation}
              selectedId={selectedId}
              onSelectId={setSelectedId}
              jsonData={jsonData}
            />
          </div>
          <div className="mt-3 text-[10px] text-slate-500 flex items-center justify-between px-1">
            <span>💡 Draw custom field coordinates by clicking and dragging on the tax form canvas.</span>
            <span>⌨️ Use arrow keys (Shift+arrow for micro-movements) to move selected fields.</span>
          </div>
        </section>

        {/* Right pane: Split Config Inspector / JSON Payload Editor */}
        <aside className="w-[480px] border-l border-slate-800 bg-slate-900/20 flex flex-col overflow-hidden">
          {/* Navigation Controls for Tabs */}
          <div className="flex border-b border-slate-800 bg-slate-900 px-4 pt-2">
            <button
              onClick={() => setActiveRightTab('editor')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                activeRightTab === 'editor'
                  ? 'border-teal-500 text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              JSON & Map Schema
            </button>
            <button
              onClick={() => setActiveRightTab('code')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                activeRightTab === 'code'
                  ? 'border-teal-500 text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              Dev Specifications
            </button>
          </div>

          {/* Render Active View */}
          <div className="flex-1 overflow-hidden p-4 flex flex-col gap-4">
            {activeRightTab === 'editor' ? (
              <>
                <div className="h-[220px] flex-shrink-0">
                  <InspectorSidebar
                    selectedAnnotation={selectedAnnotation}
                    onUpdateAnnotation={handleUpdateAnnotation}
                    onDeleteAnnotation={handleDeleteAnnotation}
                    availablePaths={availablePaths}
                  />
                </div>
                <div className="flex-1 min-h-0">
                  <JSONPayloadEditor
                    initialData={jsonData}
                    onChange={(data) => setJsonData(data)}
                    onSelectPath={(path) => {
                      if (selectedAnnotation) {
                        handleUpdateAnnotation({
                          ...selectedAnnotation,
                          binding: { ...selectedAnnotation.binding, path }
                        });
                      }
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 min-h-0">
                <CodeGenerator />
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
