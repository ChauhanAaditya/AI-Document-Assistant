from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# ──────────────────────────────────────────────
# Document Schemas
# ──────────────────────────────────────────────

class DocumentInfo(BaseModel):
    """Metadata for an uploaded document."""
    id: str = Field(..., description="Unique document identifier")
    filename: str = Field(..., description="Original filename")
    file_type: str = Field(..., description="File extension (pdf, docx, txt)")
    chunk_count: int = Field(..., description="Number of text chunks created")
    uploaded_at: str = Field(..., description="ISO timestamp of upload")
    file_size: int = Field(0, description="File size in bytes")


class UploadResponse(BaseModel):
    """Response returned after a successful document upload."""
    success: bool = Field(..., description="Whether the upload succeeded")
    message: str = Field(..., description="Human-readable status message")
    document: Optional[DocumentInfo] = Field(None, description="Document metadata if successful")


class DocumentListResponse(BaseModel):
    """Response containing list of all uploaded documents."""
    documents: list[DocumentInfo] = Field(default_factory=list)
    total: int = Field(0, description="Total number of documents")


class DeleteResponse(BaseModel):
    """Response after deleting a document."""
    success: bool
    message: str


# ──────────────────────────────────────────────
# Chat / RAG Schemas
# ──────────────────────────────────────────────

class ChatRequest(BaseModel):
    """Incoming chat request from the frontend."""
    question: str = Field(..., min_length=1, description="User's question")
    document_id: str = Field(..., description="ID of the document to query against")


class SourceDocument(BaseModel):
    """A source chunk that contributed to the answer."""
    content: str = Field(..., description="Text content of the source chunk")
    page: Optional[int] = Field(None, description="Page number if available")
    chunk_index: Optional[int] = Field(None, description="Index of the chunk")
    relevance_score: Optional[float] = Field(None, description="Similarity score")


class StructuredAnswer(BaseModel):
    """Structured LLM output validated by Pydantic — used with LangChain's .with_structured_output()."""
    answer: str = Field(..., description="The comprehensive answer to the user's question based on the provided context")
    sources_used: list[int] = Field(
        default_factory=list,
        description="List of 1-based indices of the source chunks that were used to form the answer"
    )
    confidence: str = Field(
        "medium",
        description="Confidence level of the answer: 'high', 'medium', or 'low'"
    )
    follow_up_questions: list[str] = Field(
        default_factory=list,
        description="2-3 suggested follow-up questions the user might ask"
    )


class ChatResponse(BaseModel):
    """Full chat response sent to the frontend."""
    answer: str = Field(..., description="The AI-generated answer")
    sources: list[SourceDocument] = Field(default_factory=list, description="Source chunks used")
    confidence: str = Field("medium", description="Confidence level")
    follow_up_questions: list[str] = Field(default_factory=list, description="Suggested follow-ups")
    document_id: str = Field(..., description="The document that was queried")
