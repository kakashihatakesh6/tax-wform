You are working on the existing Instead Form Engine (Tax Box Annotator Spec) Next.js application.

Your task is to integrate a production-quality AI chatbot helper/co-pilot into this application using:

* Next.js App Router (existing application)
* TypeScript
* MongoDB (for storing chatbot sessions, saved annotations, and vector chunks)
* LangChain
* MongoDB Vector Search
* Groq LLM (with Gemini fallback)
* RAG (Retrieval-Augmented Generation)

IMPORTANT:

* Do NOT create a separate Express/Node.js backend.
* Use the existing Next.js server-side API Route Handlers.
* Do NOT break or rewrite the existing form annotation canvas, coordinate scaling, or code-generation functionalities.
* First inspect the existing project structure, page state, component logic, environment variables, and UI before making changes.
* Reuse existing utilities (such as `resolvePath`, `extractPaths`, bounds structures, and formatting helpers) wherever possible.

## 1. First inspect the existing application

Before implementing anything, inspect:

* [package.json](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/package.json) (Next.js v16.3.1, React 19.2.8, Tailwind CSS v4, TypeScript v5)
* `src/app/` directory (App Router page at [page.tsx](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/app/page.tsx) containing active annotations, taxpayer JSON, layout exports, and template selection state)
* `src/components/` (Form canvas editor [FormCanvas.tsx](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/components/FormCanvas.tsx), Sidebar controls [InspectorSidebar.tsx](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/components/InspectorSidebar.tsx), Payload editor [JSONPayloadEditor.tsx](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/components/JSONPayloadEditor.tsx), Code generator templates [CodeGenerator.tsx](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/components/CodeGenerator.tsx))
* `src/utils/` (Path resolution and path parser [pathResolver.ts](file:///c:/Users/Nikhil/Documents/GitHub/tax-wform/src/utils/pathResolver.ts))
* `demo/` (Static JSON specs like `w9_spec.json`, taxpayer files like `w9_data.json`, and python compilation scripts like `burn_annotations.py`)
* existing environment variables in `.env` (such as `GROQ_API_KEY`, `GEMINI_API_KEY`, `GROQ_MODEL`)
* existing styling system (Tailwind CSS v4 with custom dark layout (`bg-[#0B0F19]`), borders, and teal/cyan accents)

Determine how to connect to MongoDB securely on the server-side without duplicating connection logic.

## 2. Target architecture

Implement the following architecture:

User (Tax Operator / Developer)
↓
Chatbot UI (floating widget on workspace)
↓
POST /api/chat
↓
Next.js Server Route Handler (App Router: src/app/api/chat/route.ts)
↓
LangChain
↓
┌─────────────────────────────────┐
│                                 │
│ MongoDB Vector Search           │
│                                 │
│ IRS Instructions / Spec Standard│
│                                 │
└───────────────┬─────────────────┘
│
+
│
┌───────────────▼─────────────────┐
│ MongoDB structured data         │
│                                 │
│ Saved Annotation Specs /        │
│ Taxpayer JSON Profiles          │
└───────────────┬─────────────────┘
│
▼
Context / Tools (Read-only specs & data)
│
▼
Groq LLM / Gemini API
│
▼
Answer (Explanation / Mapping helper / Code snippet)

Everything should remain inside the existing Next.js App Router application.

## 3. Recommended folder structure

Create a clean structure similar to:

```
src/app/
├── api/
│   └── chat/
│       └── route.ts
│
src/components/
└── chatbot/
    ├── Chatbot.tsx
    ├── ChatMessage.tsx
    ├── ChatInput.tsx
    └── ChatLoading.tsx

src/lib/
├── mongodb.ts                         # Server-only MongoDB connection utility
└── ai/
    ├── llm.ts                         # LLM model initializer (Groq or Gemini)
    ├── embeddings.ts                  # Vector embedding model config
    ├── vectorStore.ts                 # MongoDB Vector Store adapter
    ├── retriever.ts                   # Search retriever for instructions
    ├── prompts.ts                     # System instructions and prompt templates
    ├── tools.ts                       # Read-only tools for reading specs/profiles
    └── rag.ts                         # LangChain chain or agent runner

scripts/
└── ingest-knowledge.ts                # Ingestion script for Vector Search

knowledge/
├── irs_w9_instructions.pdf            # IRS Form W-9 official instruction source
├── irs_f1040_instructions.pdf         # IRS Form 1040 official instruction source
└── specification_standard.md          # Guide on the Instead Box Annotator Specification standard
```

Keep the actual structure consistent with the existing project layout.

## 4. Chat API

Create:

`src/app/api/chat/route.ts`

The route should:

1. Accept a POST request.
2. Validate the user's message.
3. Pass the message to the RAG/AI layer.
4. Retrieve relevant IRS instruction details or specification references.
5. Optionally retrieve active/saved specifications or taxpayer templates using tools.
6. Send the final context to Groq or Gemini.
7. Return the generated response (streaming preferred if supported).
8. Handle errors safely.
9. Never expose API keys or database credentials to the client.

Keep route.ts thin. The business logic should live under `src/lib/ai/`.

## 5. Groq & LLM integration

Create a dedicated:

`src/lib/ai/llm.ts`

Configure the LLM model there.

Use environment variables:

`GROQ_API_KEY=...`
`GROQ_MODEL=...`
`GEMINI_API_KEY=...`

Support fallback to Gemini if Groq is unavailable or selected. Do not expose the keys through `NEXT_PUBLIC_*` variables.
Use the model through LangChain-compatible APIs.

## 6. Embeddings

Create:

`src/lib/ai/embeddings.ts`

Use a proper embedding model for semantic search.
The embedding provider should also be configurable through environment variables.
The embedding dimensions configured in MongoDB Vector Search MUST exactly match the selected embedding model (e.g., 1536 for OpenAI, 768 for Nomadic, or appropriate Cohere dimensions).

## 7. MongoDB Vector Search

Create:

`src/lib/ai/vectorStore.ts`

Use LangChain's MongoDB integration where appropriate.
Create/use a dedicated collection:

`knowledge_chunks`

Each document should conceptually look like:

```json
{
  "_id": "...",
  "content": "Line 1. Enter your name as shown on your charter or other legal document...",
  "embedding": [...],
  "metadata": {
    "source": "irs_w9_instructions.pdf",
    "type": "irs_instructions",
    "form": "w9",
    "section": "Line 1 Name"
  }
}
```

Do NOT mix RAG chunks with other application data.

## 8. MongoDB Vector Search index

Create documentation/configuration for the required MongoDB Atlas Vector Search index.
The vector index should target `knowledge_chunks.embedding` using cosine similarity (or appropriate metric).
Configure metadata fields that can be used for filtering, such as:
* `metadata.type`
* `metadata.form`
* `metadata.section`

Provide clear instructions for creating the Atlas Vector Search index.

## 9. Knowledge base

The chatbot's static knowledge base should contain IRS form instructions and specification documentation:

Create/use:
`knowledge/`
├── `irs_w9_instructions.pdf`  # Instructions for completing W-9
├── `irs_f1040_instructions.pdf` # Instructions for individual income tax
└── `specification_standard.md` # Detailed guide explaining:
    - Resolution-independent coordinate mapping (bounds 0.0 to 1.0)
    - Deep path binding (e.g., `taxpayer.w2s[0].employer.ein`)
    - Formatting transformations (SSN, EIN, currency rounding, comb spacing)
    - Code generation templates (pdf-lib for TS, ReportLab for Python)

## 10. Ingestion pipeline

Create:

`scripts/ingest-knowledge.ts`

The ingestion pipeline should:
1. Load knowledge files (PDFs, Markdown guides).
2. Split documents into logical sections or chunks.
3. Attach metadata (form name, section header, document source).
4. Generate embeddings.
5. Store chunks + embeddings in MongoDB.
6. Support re-running safely without duplicate entries.

Add an appropriate package.json script:
`"ingest:knowledge": "tsx scripts/ingest-knowledge.ts"`

## 11. RAG retriever

Create:

`src/lib/ai/retriever.ts`

The retriever should:
1. Receive the user's question.
2. Generate the query embedding.
3. Perform MongoDB Vector Search on the `knowledge_chunks` collection.
4. Retrieve the most relevant chunks (top-K configurable).
5. Return the context to the RAG pipeline.

## 12. RAG orchestration

Create:

`src/lib/ai/rag.ts`

Orchestrate the QA chain. Keep the implementation modular.

## 13. Prompt

Create:

`src/lib/ai/prompts.ts`

The system prompt should establish that the chatbot is a specialized Instead Tax Form Annotation Specification Assistant.
It should:
* Answer questions about IRS completion guidelines (from retrieved context).
* Explain Instead annotation specification guidelines (bounds, paths, formatting).
* Assist developers in composing/validating binding paths or writing custom python/typescript builders.
* Never invent IRS instructions or specification guidelines.
* Clearly say when information is unavailable.
* Maintain a professional, technical, and developer-friendly tone.

## 14. MongoDB tools

Implement read-only tools to expose structured data about the workspace:

Create:

`src/lib/ai/tools.ts`

Potential tools:
* `getSavedSpecifications`: Retrieves available templates.
* `getTaxpayerProfiles`: Retrieves current test taxpayer payload schemas.
* `getSpecByName`: Returns a specific form layout annotation list by name (e.g., `irs_w9` or `irs_1040`).

The tools must be strictly read-only and never allow modification or deletion.

## 15. Hybrid RAG + tools

The final architecture should support resolving hybrid developer questions like:
* "Which fields in my W-9 specification are configured with SSN formatting?"
* "Generate a Python ReportLab compilation snippet for my current Form 1040 annotations."
* "What does the IRS say about entering a sole proprietor's business name on line 2, and what binding path should I use?"

## 16. Chatbot UI & State Integration

Add a polished chatbot UI to the existing workspace page:
* Floating widget: Render a floating action button at the bottom-right of the dashboard that expands into a chat panel.
* Theme matching: Style the chat UI with the existing dark theme colors (`bg-[#0B0F19]`, card borders, scrollbars, and teal/cyan buttons `#0D9488`).
* Copilot Context: Allow the chatbot component to optionally access the current active client-side `annotations` array and `jsonData` payload. This lets the chatbot act as a live co-pilot that can read the user's active editor session and offer context-aware advice.
* Responsiveness: Optimize the chat panel size to fit nicely alongside the SVG canvas on desktop and adjust layout on smaller screens.

## 17. Streaming

Implement token-by-token text streaming from Groq or Gemini so the assistant starts responding immediately.

## 18. Conversation history

Maintain conversation history in-memory or on the client-side for the current active workspace session. Avoid storing session chats in the database unless explicitly requested.

## 19. Security

* Keep all API keys (`GROQ_API_KEY`, `GEMINI_API_KEY`) and database URIs server-side. Never prefix with `NEXT_PUBLIC_`.
* Validate all requests to `/api/chat`.
* Treat retrieved documents and tools input as untrusted context.

## 20. Environment variables

Update `.env` or `.env.example` with:

```env
MONGODB_URI=
GROQ_API_KEY=
GROQ_MODEL=
GEMINI_API_KEY=
```

Do not expose secrets in Git.

## 21. Package installation

Install required LangChain, MongoDB, and parsing libraries:
* `@langchain/core`
* `@langchain/mongodb`
* `@langchain/groq` or `@google/generative-ai`
* `mongodb`
* `pdf-parse` (or equivalent for parsing IRS PDFs during ingestion)

Verify compatibility with React 19 and Next.js v16.3.1.

## 22. Error handling

Handle API timeouts, missing DB credentials, vector index missing errors, and empty queries. Explain clearly to the user if the vector search index is still compiling.

## 23. Performance

Reuse MongoDB client connections; do not open a new client on every chat request. Cache retriever queries where appropriate.

## 24. TypeScript

Maintain strict TypeScript definitions for `ChatMessage`, `Annotation`, `Bounds`, `RetrievedDocument`, and tool outputs. Avoid using `any` type annotations.

## 25. Final expected result

The chatbot should be fully functional in the workspace, providing an interactive, intelligent co-pilot for setting up tax box specifications and compiling vector PDFs.
