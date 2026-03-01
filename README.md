<p align="center">
  <h1 align="center">📄 AI Document Assistant</h1>
  <p align="center">
    A full-stack RAG (Retrieval-Augmented Generation) application for chatting with your documents using AI.
    <br />
    Upload PDFs, DOCX, or TXT files and ask questions — get structured, source-cited answers powered by Gemini.
  </p>
</p>

---

## ✨ Features

- **Multi-Format Document Upload** — Supports PDF, DOCX, and TXT files
- **RAG Pipeline** — Chunks documents, generates embeddings, and retrieves relevant context for every query
- **Structured AI Responses** — Answers include confidence scores, source citations, and suggested follow-up questions
- **Persistent Vector Store** — ChromaDB stores embeddings on disk, so documents survive server restarts
- **Document Management** — Upload, list, inspect, and delete documents via REST API
- **Modern Chat UI** — Clean, responsive React frontend with real-time chat experience

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Vite |
| **Backend** | FastAPI, Python, Uvicorn |
| **AI / LLM** | Google Gemini (via LangChain), Gemini Embeddings |
| **Vector DB** | ChromaDB (persistent, cosine similarity) |
| **Validation** | Pydantic v2, LangChain Structured Output |
| **Doc Parsing** | PyPDF, python-docx |

---

## 📁 Project Structure

```
RAG_x/
├── backend/
│   ├── main.py                  # FastAPI app entry point
│   ├── config.py                # Pydantic Settings (env-based config)
│   ├── requirements.txt
│   ├── .env.example
│   ├── models/
│   │   └── schemas.py           # Pydantic request/response schemas
│   ├── routes/
│   │   ├── documents.py         # Upload, list, delete documents
│   │   └── chat.py              # Chat endpoint (RAG query)
│   └── services/
│       ├── document_processor.py  # File saving, text extraction, chunking
│       ├── vector_store.py        # ChromaDB embedding storage & retrieval
│       └── rag_chain.py           # LangChain RAG chain with structured output
│
└── frontend/
    ├── src/
    │   ├── App.tsx              # Main layout (sidebar + chat)
    │   ├── components/
    │   │   ├── DocumentUpload.tsx
    │   │   ├── DocumentList.tsx
    │   │   ├── ChatInterface.tsx
    │   │   └── ChatMessage.tsx
    │   └── stores/              # Zustand state management
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+
- **Google Gemini API Key** — Get one from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env       # Windows
# cp .env.example .env       # macOS/Linux
```

Edit `.env` and add your Gemini API key:

```env
GOOGLE_API_KEY=your-gemini-api-key-here
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` with docs at `http://localhost:8000/docs`.

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The frontend will be available at `http://localhost:5173`.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/documents/upload` | Upload a document (multipart form) |
| `GET` | `/documents/` | List all uploaded documents |
| `GET` | `/documents/{id}` | Get document metadata |
| `DELETE` | `/documents/{id}` | Delete a document and its embeddings |
| `POST` | `/chat/` | Ask a question about a document |

### Example Chat Request

```json
POST /chat/
{
  "question": "What are the key findings?",
  "document_id": "abc-123-def"
}
```

### Example Chat Response

```json
{
  "answer": "The key findings include...",
  "sources": [
    {
      "content": "Relevant chunk text...",
      "page": 3,
      "chunk_index": 12,
      "relevance_score": 0.8742
    }
  ],
  "confidence": "high",
  "follow_up_questions": [
    "What methodology was used?",
    "How do these findings compare to previous studies?"
  ],
  "document_id": "abc-123-def"
}
```

---

## ⚙️ Configuration

All settings are configured via environment variables (or `.env` file):

| Variable | Default | Description |
|---|---|---|
| `GOOGLE_API_KEY` | — | **(Required)** Your Gemini API key |
| `CHROMA_PERSIST_DIR` | `./chroma_data` | ChromaDB storage directory |
| `UPLOAD_DIR` | `./uploads` | Uploaded files directory |
| `CHUNK_SIZE` | `1000` | Characters per text chunk |
| `CHUNK_OVERLAP` | `200` | Overlap between chunks |

---

## 🧠 How It Works

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────┐
│  Upload  │────▶│  Extract     │────▶│  Chunk &     │────▶│  Store   │
│  Document│     │  Text        │     │  Split       │     │  in      │
│          │     │  (PDF/DOCX/  │     │  (Recursive  │     │  ChromaDB│
│          │     │   TXT)       │     │   Splitter)  │     │          │
└──────────┘     └──────────────┘     └──────────────┘     └──────────┘

┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────┐
│  User    │────▶│  Embed       │────▶│  Retrieve    │────▶│  Gemini  │
│  Question│     │  Query       │     │  Top-K       │     │  LLM     │
│          │     │  (Gemini     │     │  Chunks      │     │  Generate│
│          │     │   Embeddings)│     │  (Cosine)    │     │  Answer  │
└──────────┘     └──────────────┘     └──────────────┘     └──────────┘
```

1. **Upload** — Document is saved and text is extracted
2. **Chunk** — Text is split into overlapping chunks using LangChain's `RecursiveCharacterTextSplitter`
3. **Embed** — Chunks are embedded using `gemini-embedding-001` and stored in ChromaDB
4. **Query** — User question is embedded and matched against stored chunks via cosine similarity
5. **Generate** — Top-K chunks are passed as context to Gemini, which returns a structured answer with citations
