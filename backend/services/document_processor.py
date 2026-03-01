import os
import uuid
import shutil
from pathlib import Path
from datetime import datetime, timezone

from pypdf import PdfReader
from docx import Document as DocxDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import settings


class DocumentProcessor:
    """Handles file upload, text extraction, and chunking."""

    SUPPORTED_TYPES = {"pdf", "docx", "txt"}

    def __init__(self):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
        settings.ensure_dirs()

    def save_uploaded_file(self, file_content: bytes, filename: str) -> tuple[str, str]:
        """Save uploaded file and return (doc_id, file_path)."""
        doc_id = str(uuid.uuid4())
        ext = Path(filename).suffix.lower()
        save_path = os.path.join(settings.upload_dir, f"{doc_id}{ext}")
        with open(save_path, "wb") as f:
            f.write(file_content)
        return doc_id, save_path

    def extract_text(self, file_path: str) -> list[dict]:
        """Extract text from a file. Returns list of {'text': str, 'page': int|None}."""
        ext = Path(file_path).suffix.lower().lstrip(".")

        if ext == "pdf":
            return self._extract_pdf(file_path)
        elif ext == "docx":
            return self._extract_docx(file_path)
        elif ext == "txt":
            return self._extract_txt(file_path)
        else:
            raise ValueError(f"Unsupported file type: {ext}")

    def _extract_pdf(self, file_path: str) -> list[dict]:
        reader = PdfReader(file_path)
        pages = []
        for i, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            if text.strip():
                pages.append({"text": text, "page": i + 1})
        return pages

    def _extract_docx(self, file_path: str) -> list[dict]:
        doc = DocxDocument(file_path)
        full_text = "\n".join(para.text for para in doc.paragraphs if para.text.strip())
        if full_text.strip():
            return [{"text": full_text, "page": None}]
        return []

    def _extract_txt(self, file_path: str) -> list[dict]:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        if content.strip():
            return [{"text": content, "page": None}]
        return []

    def chunk_text(self, pages: list[dict], doc_id: str) -> list[dict]:
        """Split extracted pages into chunks with metadata."""
        all_chunks = []
        chunk_index = 0

        for page_data in pages:
            chunks = self.text_splitter.split_text(page_data["text"])
            for chunk_text in chunks:
                # ChromaDB does not accept None values in metadata
                metadata = {
                    "doc_id": doc_id,
                    "chunk_index": chunk_index,
                }
                if page_data.get("page") is not None:
                    metadata["page"] = page_data["page"]

                all_chunks.append({
                    "text": chunk_text,
                    "metadata": metadata,
                    "id": f"{doc_id}_chunk_{chunk_index}",
                })
                chunk_index += 1

        return all_chunks

    def process_file(self, file_content: bytes, filename: str) -> tuple[str, list[dict], str]:
        """Full pipeline: save → extract → chunk. Returns (doc_id, chunks, file_path)."""
        ext = Path(filename).suffix.lower().lstrip(".")
        if ext not in self.SUPPORTED_TYPES:
            raise ValueError(f"Unsupported file type: {ext}. Supported: {', '.join(self.SUPPORTED_TYPES)}")

        doc_id, file_path = self.save_uploaded_file(file_content, filename)
        pages = self.extract_text(file_path)

        if not pages:
            # Clean up if no text was extracted
            os.remove(file_path)
            raise ValueError("Could not extract any text from the uploaded file.")

        chunks = self.chunk_text(pages, doc_id)
        return doc_id, chunks, file_path

    def delete_file(self, file_path: str):
        """Remove an uploaded file from disk."""
        if os.path.exists(file_path):
            os.remove(file_path)


# Singleton instance
document_processor = DocumentProcessor()
