# 🎨 Instead Form Engine (Tax Box Annotator Spec)

[![Next.js](https://img.shields.io/badge/Next.js-15.0-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

An interactive, high-fidelity web-based editor and PDF compilation engine for U.S. tax forms (e.g., Form W-9, Form 1040). Instead Form Engine allows developers and tax operators to map, format, and overlay nested taxpayer JSON data onto official tax forms at runtime using a resolution-independent coordinate system.

---

## 🚀 Key Features

*   **✨ Interactive Bounding Canvas:** Click and drag on tax form vectors to draw custom text and checkbox coordinates. Fine-tune alignments with arrow keys.
*   **📐 Normalized Coordinates:** All field position mappings use coordinate bounds from `0.0` to `1.0`. This ensures 100% resolution independence whether drawn on the web or printed onto a 300 DPI vector PDF.
*   **🔗 Deep JSON Path Binding:** Bind fields to complex, deeply nested JSON properties using dot and array bracket notation (e.g., `taxpayer.w2s[0].employer.ein`).
*   **🔤 Tax-Compliant Casing & Masks:** Automatically transforms inputs to uppercase (strongly preferred by the IRS for OCR readability) and formats masks for SSNs (`XXX-XX-XXXX`) and EINs (`XX-XXXXXXX`).
*   **📊 Grid Comb Spacing:** Auto-distributes digits across individual character boxes with template-aware column ratios and hyphen gaps (perfect for SSN and EIN boxes).
*   **💾 Spec Import/Export:** Export your mapping layout as a standardized JSON specification file, or import an existing configuration with one click.
*   **⚡ Multi-Language PDF Builders:** Instantly copy copy-pasteable PDF compilation scripts in **TypeScript (pdf-lib)** and **Python (ReportLab)**.

---

## 🏗️ How It Works (The Annotation Pipeline)

```mermaid
graph LR
    A[Taxpayer JSON Data] --> C[Instead Mapping Specification]
    B[Interactive Canvas Editor] --> C
    C --> D[PDF Vector Templates]
    D --> E[TypeScript / Python Compiler]
    E --> F[Stamped IRS PDFs]
    
    style B fill:#0d9488,stroke:#0f766e,color:#ffffff
    style E fill:#4f46e5,stroke:#4338ca,color:#ffffff
    style F fill:#059669,stroke:#047857,color:#ffffff
```

---

## 💻 Getting Started

### 📋 Prerequisites

*   **Frontend Web Editor:** [Node.js](https://nodejs.org/) (v18.0 or higher) & `npm`
*   **Python PDF Compiler Demo:** [Python](https://www.python.org/) (v3.10 or higher) & `pip`

---

### 🌐 1. Setting Up the Web-Based Workspace (Frontend Editor)

Draw annotations, preview mock payloads, and export the specification layout.

#### ⬇️ Step 1. Clone the Repository
```bash
git clone https://github.com/kakashihatakesh6/tax-wform.git
cd tax-wform
```

#### 📦 Step 2. Install Project Dependencies
```bash
npm install
```

#### ⚡ Step 3. Launch the Development Server
```bash
npm run dev
```

#### 🌍 Step 4. Open the App in Your Browser
Navigate to **[http://localhost:3000](http://localhost:3000)** (or the port shown in your terminal).

*   **Draw Field Boxes:** Click and drag anywhere on the form template.
*   **Fine-Tune Positions:** Select a box and tap arrow keys (hold `Shift` for micro-adjustments; hold `Ctrl` or `Alt` to resize).
*   **Bind & Test:** Select any field, choose a path from the Taxpayer JSON Payload, and watch it render in real-time.
*   **Export Layout Spec:** Click **Export Spec** to download your custom layout.

---

### 🐍 2. Setting Up the PDF Stamp Engine (Python CLI Demo)

Compile blank templates and stamp data into final PDFs using the specification JSON files.

#### 📦 Step 1. Install PDF Libraries
```bash
pip install reportlab pypdf
```

#### 🏃‍♂️ Step 2. Run the Demo Compilation
```bash
python demo/run_demo.py
```

#### 🎉 Step 3. Inspect the Compiled Outputs
Check the newly generated files in the `demo/` folder:
*   `demo/w9_template.pdf` and `demo/f1040_template.pdf` (Clean vector base forms)
*   `demo/w9_filled.pdf` (Data-annotated W-9 Form)
*   `demo/f1040_filled.pdf` (Data-annotated Form 1040)

---

## 📄 Specification Schema

The coordinates, paths, and formatting rules are defined in a standardized JSON schema:

```json
{
  "id": "w9_ssn",
  "label": "Social Security No",
  "pageNumber": 1,
  "bounds": {
    "x": 0.052,
    "y": 0.523,
    "width": 0.356,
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

## 🛠️ Tech Stack & Architecture

*   **Core Logic & UI:** Next.js (App Router), TypeScript, and React.
*   **Form Graphics:** Crisp, vector-based SVG graphics simulating IRS forms.
*   **Styling & Theme:** Vanilla CSS & Tailwind CSS dark theme with teal accents.
*   **PDF Generation (Web Spec):** Inter-operable scripts compatible with `pdf-lib` (Node) and `ReportLab` (Python).

---

## 🔮 Future Enhancements Roadmap

1.  **🤖 Computer Vision (OCR) Bounds Detection:** Auto-detect coordinates of checkbox blocks and fill lines.
2.  **🔀 Dynamic Rendering Expressions:** Support conditional bindings (e.g. `taxpayer.filingStatus === 'single' ? taxpayer.salary : 0`).
3.  **📑 Multi-Page Repeat Rows:** Spacing algorithms for dynamically generating lines (e.g., list of capital gains or W-2 income sources).

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
