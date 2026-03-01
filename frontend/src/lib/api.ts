const API_BASE = '/api';

// ── Types ──────────────────────────────────

export interface DocumentInfo {
    id: string;
    filename: string;
    file_type: string;
    chunk_count: number;
    uploaded_at: string;
    file_size: number;
}

export interface UploadResponse {
    success: boolean;
    message: string;
    document: DocumentInfo | null;
}

export interface SourceDocument {
    content: string;
    page: number | null;
    chunk_index: number | null;
    relevance_score: number | null;
}

export interface ChatResponse {
    answer: string;
    sources: SourceDocument[];
    confidence: string;
    follow_up_questions: string[];
    document_id: string;
}

export interface DocumentListResponse {
    documents: DocumentInfo[];
    total: number;
}

// ── API Functions ──────────────────────────

export async function uploadDocument(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/documents/upload`, {
        method: 'POST',
        body: formData,
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({ detail: 'Upload failed' }));
        throw new Error(error.detail || 'Upload failed');
    }

    return res.json();
}

export async function fetchDocuments(): Promise<DocumentListResponse> {
    const res = await fetch(`${API_BASE}/documents/`);
    if (!res.ok) throw new Error('Failed to fetch documents');
    return res.json();
}

export async function deleteDocument(documentId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/documents/${documentId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete document');
}

export async function chatWithDocument(
    question: string,
    documentId: string
): Promise<ChatResponse> {
    const res = await fetch(`${API_BASE}/chat/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, document_id: documentId }),
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({ detail: 'Chat request failed' }));
        throw new Error(error.detail || 'Chat request failed');
    }

    return res.json();
}
