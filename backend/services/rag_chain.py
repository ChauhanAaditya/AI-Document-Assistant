from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser

from models.schemas import StructuredAnswer, SourceDocument, ChatResponse
from services.vector_store import vector_store
from config import settings


RAG_SYSTEM_PROMPT = """You are an expert document analyst. Answer the user's question based ONLY on the provided context from the document.

Rules:
1. Only use information from the context provided below. Do not use prior knowledge.
2. If the context does not contain enough information to answer, say so clearly.
3. Cite which source chunks you used by their 1-based index numbers.
4. Rate your confidence as "high", "medium", or "low" based on how well the context answers the question.
5. Suggest 2-3 follow-up questions the user might want to ask about the document.

{format_instructions}

CONTEXT FROM DOCUMENT:
{context}
"""


class RAGChain:
    """Retrieval Augmented Generation chain using LangChain + Gemini with structured output."""

    def __init__(self):
        self._llm = ChatGoogleGenerativeAI(
            model=settings.llm_model,
            google_api_key=settings.google_api_key,
            temperature=0.3,
            max_tokens=2048,
        )

        self._parser = PydanticOutputParser(pydantic_object=StructuredAnswer)

        self._prompt = ChatPromptTemplate.from_messages([
            ("system", RAG_SYSTEM_PROMPT),
            ("human", "{question}"),
        ])

    def _format_context(self, chunks: list[dict]) -> str:
        """Format retrieved chunks into a numbered context string."""
        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            page_info = ""
            if chunk.get("metadata", {}).get("page"):
                page_info = f" (Page {chunk['metadata']['page']})"
            context_parts.append(f"[Source {i}]{page_info}:\n{chunk['content']}")
        return "\n\n---\n\n".join(context_parts)

    async def query(self, question: str, document_id: str) -> ChatResponse:
        """Run the full RAG pipeline: retrieve → format → generate structured answer."""

        # 1. Retrieve relevant chunks from vector store
        retrieved_chunks = vector_store.query(document_id, question)

        if not retrieved_chunks:
            return ChatResponse(
                answer="I couldn't find any relevant information in this document to answer your question. The document may not contain information related to your query.",
                sources=[],
                confidence="low",
                follow_up_questions=["What topics does this document cover?", "Can you summarize this document?"],
                document_id=document_id,
            )

        # 2. Format context from retrieved chunks
        context = self._format_context(retrieved_chunks)

        # 3. Build the chain with structured output
        chain = self._prompt | self._llm.with_structured_output(StructuredAnswer)

        # 4. Invoke the chain
        structured_answer: StructuredAnswer = await chain.ainvoke({
            "context": context,
            "question": question,
            "format_instructions": self._parser.get_format_instructions(),
        })

        # 5. Build source documents from retrieved chunks
        sources = []
        for i, chunk in enumerate(retrieved_chunks):
            sources.append(SourceDocument(
                content=chunk["content"][:300] + ("..." if len(chunk["content"]) > 300 else ""),
                page=chunk.get("metadata", {}).get("page"),
                chunk_index=chunk.get("metadata", {}).get("chunk_index"),
                relevance_score=round(1 - chunk.get("distance", 0), 4) if chunk.get("distance") is not None else None,
            ))

        # 6. Return full chat response
        return ChatResponse(
            answer=structured_answer.answer,
            sources=sources,
            confidence=structured_answer.confidence,
            follow_up_questions=structured_answer.follow_up_questions,
            document_id=document_id,
        )


# Singleton instance
rag_chain = RAGChain()
