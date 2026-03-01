import os
import json
import traceback
from pathlib import Path
from datetime import datetime, timezone

from fastapi import APIRouter, UploadFile, File, HTTPException

from models.schemas import DocumentInfo, UploadResponse, DocumentListResponse, DeleteResponse
from services.document_processor import document_processor
from services.vector_store import vector_store
from config import settings

router = APIRouter(prefix="/documents", tags=["Documents"])

# In-memory document registry (persisted as JSON)
REGISTRY_PATH = os.path.join(settings.upload_dir, "_registry.json")


def _load_registry() -> dict:
    """Load the document registry from disk."""
    if os.path.exists(REGISTRY_PATH):
        with open(REGISTRY_PATH, "r") as f:
            return json.load(f)
    return {}


def _save_registry(registry: dict):
    """Persist the document registry to disk."""
    settings.ensure_dirs()
    with open(REGISTRY_PATH, "w") as f:
        json.dump(registry, f, indent=2)


@router.post("/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload a document (PDF, DOCX, or TXT) for RAG processing."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = Path(file.filename).suffix.lower().lstrip(".")
    if ext not in document_processor.SUPPORTED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Supported: {', '.join(document_processor.SUPPORTED_TYPES)}",
        )

    try:
        content = await file.read()
        file_size = len(content)

        # Process: save → extract → chunk
        doc_id, chunks, file_path = document_processor.process_file(content, file.filename)

        # Store chunks in ChromaDB
        vector_store.add_chunks(doc_id, chunks)

        # Save to registry
        doc_info = DocumentInfo(
            id=doc_id,
            filename=file.filename,
            file_type=ext,
            chunk_count=len(chunks),
            uploaded_at=datetime.now(timezone.utc).isoformat(),
            file_size=file_size,
        )

        registry = _load_registry()
        registry[doc_id] = doc_info.model_dump()
        _save_registry(registry)

        return UploadResponse(
            success=True,
            message=f"Successfully processed '{file.filename}' into {len(chunks)} chunks.",
            document=doc_info,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing document: {str(e)}")


@router.get("/", response_model=DocumentListResponse)
async def list_documents():
    """List all uploaded documents."""
    registry = _load_registry()
    documents = [DocumentInfo(**doc) for doc in registry.values()]
    documents.sort(key=lambda d: d.uploaded_at, reverse=True)
    return DocumentListResponse(documents=documents, total=len(documents))


@router.get("/{document_id}", response_model=DocumentInfo)
async def get_document(document_id: str):
    """Get metadata for a specific document."""
    registry = _load_registry()
    if document_id not in registry:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentInfo(**registry[document_id])


@router.delete("/{document_id}", response_model=DeleteResponse)
async def delete_document(document_id: str):
    """Delete a document and its embeddings."""
    registry = _load_registry()
    if document_id not in registry:
        raise HTTPException(status_code=404, detail="Document not found")

    doc_data = registry[document_id]

    # Delete from ChromaDB
    vector_store.delete_collection(document_id)

    # Delete uploaded file
    ext = doc_data.get("file_type", "")
    file_path = os.path.join(settings.upload_dir, f"{document_id}.{ext}")
    document_processor.delete_file(file_path)

    # Remove from registry
    del registry[document_id]
    _save_registry(registry)

    return DeleteResponse(success=True, message=f"Document '{doc_data['filename']}' deleted successfully.")
