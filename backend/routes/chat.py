from fastapi import APIRouter, HTTPException

from models.schemas import ChatRequest, ChatResponse
from services.rag_chain import rag_chain
from services.vector_store import vector_store

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/", response_model=ChatResponse)
async def chat_with_document(request: ChatRequest):
    """Ask a question about an uploaded document using RAG."""
    # Verify the document exists in vector store
    if not vector_store.collection_exists(request.document_id):
        raise HTTPException(
            status_code=404,
            detail="Document not found or has no embeddings. Please upload a document first.",
        )

    try:
        response = await rag_chain.query(
            question=request.question,
            document_id=request.document_id,
        )
        return response

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating response: {str(e)}")
