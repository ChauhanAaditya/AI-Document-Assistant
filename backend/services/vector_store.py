import chromadb
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from config import settings


class VectorStoreService:
    """Manages ChromaDB collections and document embeddings."""

    def __init__(self):
        settings.ensure_dirs()
        self._client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        self._embeddings = GoogleGenerativeAIEmbeddings(
            model=settings.embedding_model,
            google_api_key=settings.google_api_key,
        )

    def _get_collection(self, doc_id: str) -> chromadb.Collection:
        """Get or create a ChromaDB collection for a document."""
        return self._client.get_or_create_collection(
            name=f"doc_{doc_id.replace('-', '_')}",
            metadata={"hnsw:space": "cosine"},
        )

    def add_chunks(self, doc_id: str, chunks: list[dict]):
        """Embed and store document chunks in ChromaDB."""
        collection = self._get_collection(doc_id)

        texts = [c["text"] for c in chunks]
        ids = [c["id"] for c in chunks]
        metadatas = [c["metadata"] for c in chunks]

        # Embed in batches of 50 to avoid API limits
        batch_size = 50
        for i in range(0, len(texts), batch_size):
            batch_texts = texts[i : i + batch_size]
            batch_ids = ids[i : i + batch_size]
            batch_meta = metadatas[i : i + batch_size]

            embeddings = self._embeddings.embed_documents(batch_texts)
            collection.add(
                documents=batch_texts,
                embeddings=embeddings,
                metadatas=batch_meta,
                ids=batch_ids,
            )

    def query(self, doc_id: str, query_text: str, n_results: int = None) -> list[dict]:
        """Query a document's collection and return relevant chunks."""
        n_results = n_results or settings.max_retrieval_results
        collection = self._get_collection(doc_id)

        if collection.count() == 0:
            return []

        query_embedding = self._embeddings.embed_query(query_text)
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(n_results, collection.count()),
            include=["documents", "metadatas", "distances"],
        )

        chunks = []
        for i in range(len(results["ids"][0])):
            chunks.append({
                "content": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i],
            })
        return chunks

    def delete_collection(self, doc_id: str):
        """Delete a document's entire collection from ChromaDB."""
        collection_name = f"doc_{doc_id.replace('-', '_')}"
        try:
            self._client.delete_collection(name=collection_name)
        except Exception:
            pass  # Collection may not exist

    def collection_exists(self, doc_id: str) -> bool:
        """Check if a collection exists for the given document."""
        collection_name = f"doc_{doc_id.replace('-', '_')}"
        try:
            col = self._client.get_collection(name=collection_name)
            return col.count() > 0
        except Exception:
            return False


# Singleton instance
vector_store = VectorStoreService()
