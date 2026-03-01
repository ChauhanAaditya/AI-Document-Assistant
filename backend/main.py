from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.documents import router as documents_router
from routes.chat import router as chat_router
from config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle handler."""
    # ── Startup ──
    settings.ensure_dirs()
    print(f"RAG API started — LLM: {settings.llm_model}")
    print(f"ChromaDB persist dir: {settings.chroma_persist_dir}")
    print(f"Upload dir: {settings.upload_dir}")
    yield
    # ── Shutdown ──
    print("RAG API shutting down...")


app = FastAPI(
    title="RAG Document Chat API",
    description="Upload documents and chat with them using AI (Gemini + ChromaDB + LangChain)",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow the React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(documents_router)
app.include_router(chat_router)


@app.get("/", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "service": "RAG Document Chat API",
        "version": "1.0.0",
    }

if __name__ == "__main__":
    import uvicorn 
    uvicorn.run(app, host="0.0.0.0", port=8000)