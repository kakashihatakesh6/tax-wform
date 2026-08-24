# 🎨 Instead Form Engine (Tax Box Annotator Spec)

[![Next.js](https://img.shields.io/badge/Next.js-16.3-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

An interactive, high-fidelity web-based editor and PDF compilation engine for official U.S. tax forms (e.g., Form W-9, Form 1040, Form W-4, Form W-2, Form 1099-NEC). **Instead Form Engine** allows developers and tax operators to map, format, and overlay nested taxpayer JSON data onto tax forms at runtime using a resolution-independent coordinate system. 

It comes equipped with an **AI Specification Co-Pilot** that can inspect your active workspace, suggest form field positions, modify layouts, update taxpayer data, and generate ready-to-use compiler scripts.

---

## 🚀 Key Features

*   **✨ Interactive Bounding Canvas:** Click and drag on tax form vectors to draw custom text and checkbox coordinates. Fine-tune alignments and resize with arrow key combinations.
*   **📐 Normalized Coordinates:** All field position mappings use coordinate bounds from `0.0` to `1.0`. This ensures 100% resolution independence, rendering pixel-perfect boxes on the web SVG canvas and printing onto vector PDFs at high resolution (e.g., 300+ DPI).
*   **🔗 Deep JSON Path Binding:** Bind fields to complex, deeply nested JSON properties using dot and array bracket notation (e.g., `taxpayer.w2s[0].employer.ein` or `taxpayer.financials.wages`).
*   **🔤 Tax-Compliant Formatting & Masks:** Automatically transforms inputs to uppercase (strongly preferred by the IRS for OCR readability) and formats masks for SSNs (`XXX-XX-XXXX`) and EINs (`XX-XXXXXXX`).
*   **📊 Grid Comb Spacing:** Auto-distributes digits across individual character boxes with template-aware column ratios and hyphen gaps (perfect for SSN and EIN boxes).
*   **🤖 Live AI Co-Pilot:** A floating chatbot sidebar that reads the active workspace, updates annotations and taxpayer data, and assists with IRS rules.
*   **💾 Spec Import/Export:** Export your mapping layout as a standardized JSON specification file, or import an existing configuration with one click.
*   **⚡ Multi-Language PDF Builders:** Instantly copy ready-to-run PDF compilation scripts in **TypeScript (pdf-lib)** and **Python (ReportLab)**.

---

## 🏗️ Architecture & Annotation Pipeline

```mermaid
flowchart TD
    subgraph Client [Web Editor Workspace]
        A[Taxpayer JSON Data] -->|Bind Paths| C[Instead Mapping Spec]
        B[Interactive Canvas Editor] -->|Draw / Adjust Bounds| C
        G[AI Co-Pilot Chatbot] -->|Inspects Workspace / Executes Actions| C & A
    end

    subgraph Compiler [PDF Generation Engine]
        C --> D[PDF Vector Templates]
        D --> E[TypeScript / Python Compiler]
        E --> F[Stamped IRS PDFs]
    end

    style B fill:#0d9488,stroke:#0f766e,color:#ffffff
    style G fill:#4f46e5,stroke:#4338ca,color:#ffffff
    style F fill:#059669,stroke:#047857,color:#ffffff
```

---

## 💻 Tech Stack & Environment

### Frontend Application
*   **Framework:** Next.js v16.3 (App Router) & React 19
*   **Styling:** Tailwind CSS v4 (Sleek dark theme layout: `#0B0F19`)
*   **Icons:** Lucide React
*   **Languages:** TypeScript v5 & JSX

### Backend API & AI Integration
*   **LLM Providers:** Groq SDK (Primary: `openai/gpt-oss-120b` or custom) & Google Generative AI SDK (Fallback: `gemini-1.5-flash`)
*   **Client State Sync:** Real-time JSON action tag parser (`<apply_action>`)

### PDF Stamp Engine
*   **Python Libraries:** ReportLab (vector template creation), PyPDF (PDF stamping / overlay merging)

---

## 🌐 1. Setting Up the Web-Based Workspace (Frontend Editor)

Follow these steps to set up the frontend web editor.

### 📋 Prerequisites
*   [Node.js](https://nodejs.org/) (v18.0 or higher) and `npm` installed.

### ⬇️ Step 1. Clone the Repository
Open your terminal and run:
```bash
git clone https://github.com/kakashihatakesh6/tax-wform.git
cd tax-wform
```

### ⚙️ Step 2. Configure Environment Variables
Copy the example environment file:
```bash
cp .env.example .env
```
Open `.env` and fill in your API keys:
```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
GROQ_MODEL=openai/gpt-oss-120b
```
> [!NOTE]
> The AI Co-Pilot uses Groq as its primary model. If Groq is unconfigured or encounters connection errors, the workspace automatically falls back to Gemini.

### 📦 Step 3. Install Frontend Dependencies
```bash
npm install
```

### ⚡ Step 4. Launch the Development Server
```bash
npm run dev
```

### 🌍 Step 5. Open the Workspace in Your Browser
Navigate to **[http://localhost:3000](http://localhost:3000)** in your browser.

*   **Select Templates:** Toggle between Form W-9, Form 1040, Form W-4, Form W-2, and Form 1099-NEC in the header.
*   **Draw Fields:** Click and drag on the vector form image to create a new field.
*   **Fine-Tune Positions:** Click an active bounding box and use the keyboard:
    *   `Arrow Keys`: Micro-adjust position (`x`, `y`).
    *   `Shift + Arrow Keys`: Medium-adjust position.
    *   `Ctrl / Alt + Arrow Keys`: Resize width and height.
*   **Bind Path:** Map the selected box to a value path within the Taxpayer JSON payload (displayed in the right panel).
*   **Export Spec:** Click **Export Spec** to download the coordinates and mapping standard JSON.

---

## 🐍 2. Setting Up the PDF Stamp Engine (Python CLI Demo)

Compile blank IRS templates and burn/stamp your coordinates mapping data into completed PDFs.

### 📋 Prerequisites
*   [Python 3.10+](https://www.python.org/) and `pip` installed.

### 📦 Step 1. Install PDF Libraries
Run the following command to install the required Python packages:
```bash
pip install reportlab pypdf
```

### 🏃‍♂️ Step 2. Run the Demo Compilation
Execute the demo script:
```bash
python demo/run_demo.py
```

### 🎉 Step 3. Inspect the Compiled Outputs
Check the newly generated files in the [demo/](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/demo) folder:
*   `w9_template.pdf` & `f1040_template.pdf` (Clean vector base templates generated using ReportLab coordinates).
*   `w9_filled.pdf` & `f1040_filled.pdf` (Completed tax forms with mock taxpayer details overlaid at the exact specification coordinates).

---

## 🤖 3. AI Co-Pilot & Workspace Interaction Workflow

The Instead Form Engine features a sophisticated **Specification Co-Pilot** that acts as a real-time developer assistant. 

```
┌─────────────────────────────────────────────────────────────┐
│                       Client Browser                        │
├──────────────────────────────┬──────────────────────────────┤
│       Form Workspace         │      Chatbot Component       │
│   [Annotations & Payload]    │  [Sanitizes state & submits] │
└──────────────┬───────────────┴──────────────▲───────────────┘
               │                              │
               │ POST /api/chat               │ Streams Response
               ▼                              │
┌─────────────────────────────────────────────┴───────────────┐
│                    Next.js API Handler                      │
│                                                             │
│ 1. Truncates conversation history to latest 15 messages     │
│ 2. Strips coordinate values to optimize token counts        │
│ 3. Masks taxpayer details into schema skeletons             │
│ 4. Routes query to Groq (fallback to Gemini if necessary)   │
└─────────────────────────────────────────────────────────────┘
```

### 🔒 Context Sanitization & Privacy
To avoid inflating token consumption and leaking private details:
1.  **JSON Schema Skeletons:** The active taxpayer payload is recursively mapped into its types skeleton (e.g. `{"taxpayer": {"legalName": "string", "isSoleProprietor": "boolean"}}`) so that the AI understands the paths without seeing actual private values, unless the user specifically asks a question containing terms like `json`, `payload`, or `taxpayer`.
2.  **Simplified Annotations:** Coordinate boundaries (`bounds`) are stripped from the active annotations array during generic questions, saving thousands of tokens. Full coordinate specifications are only included if the user requests code generation or specification reviews.

### ⚙️ Direct Workspace Actions
The co-pilot doesn't just talk; it can modify your workspace. It outputs special `<apply_action>` tags wrapping structured JSON commands. The frontend intercepts these tags during completion and updates the state.

#### Action Actions Supported:
*   **ADD_ANNOTATIONS:** Adds new field boxes to the canvas. The AI is pre-configured with pixel-perfect coordinates for standard fields on W-9, 1040, W-4, W-2, and 1099-NEC.
*   **UPDATE_ANNOTATION:** Alters formatting (uppercase, font size, align, combSpacing) or path bindings of an existing annotation.
*   **DELETE_ANNOTATION:** Removes annotations by ID.
*   **UPDATE_JSON_DATA:** Updates values inside the taxpayer mock dataset.

> [!IMPORTANT]
> **Mutually Exclusive Checkbox Enforcement:**
> When the AI invokes `UPDATE_JSON_DATA` to set a checkbox to `true`, the application automatically resolves mutual exclusivity:
> *   **W-9 Classifications:** Selecting `isSoleProprietor` automatically resets `isCCorporation`, `isSCorporation`, and `isPartnership` to `false`.
> *   **1040 / W-4 Statuses:** Selecting a filing status (e.g. `isSingle`) automatically resets the other filing statuses.

---

## 📄 Specification Schema Example

Annotations are saved and imported as standard JSON arrays matching this structure:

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
    "case": "upper",
    "combSpacing": {
      "enabled": true,
      "charCount": 9
    }
  }
}
```

---

## 📂 Project Structure

```
tax-wform/
├── demo/                              # Python PDF stamp engine demo
│   ├── burn_annotations.py            # Overlays taxpayer data onto blank template
│   ├── generate_template.py           # Generates vector template PDF structures
│   ├── run_demo.py                    # Main orchestration script for python demo
│   └── *_spec.json                    # Form coordinates specification files
├── src/
│   ├── app/
│   │   ├── api/chat/route.ts          # Server-side API handler for chatbot
│   │   ├── globals.css                # Custom global styles and scrollbars
│   │   ├── layout.tsx                 # Root layout configuration
│   │   └── page.tsx                   # Main dashboard workspace layout
│   ├── components/
│   │   ├── chatbot/
│   │   │   └── Chatbot.tsx            # Floating chatbot component & actions parser
│   │   ├── CodeGenerator.tsx          # Real-time script exporter (ReportLab & pdf-lib)
│   │   ├── FormCanvas.tsx             # Interactive SVG vector form canvas
│   │   ├── InspectorSidebar.tsx       # Sidebar inspector to edit bounds and options
│   │   └── JSONPayloadEditor.tsx      # Sidebar editor to inspect mock datasets
│   └── utils/
│       └── pathResolver.ts            # Key path extractor and path resolver helpers
├── package.json                       # Next.js frontend dependencies
├── tsconfig.json                      # TypeScript configuration
└── .env.example                       # Sample environment config
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
