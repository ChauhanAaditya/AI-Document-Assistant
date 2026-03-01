import { create } from 'zustand';
import {
    DocumentInfo,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
} from '@/lib/api';

interface DocumentState {
    documents: DocumentInfo[];
    activeDocumentId: string | null;
    isUploading: boolean;
    uploadProgress: string;
    error: string | null;

    // Actions
    loadDocuments: () => Promise<void>;
    upload: (file: File) => Promise<void>;
    removeDocument: (id: string) => Promise<void>;
    setActiveDocument: (id: string | null) => void;
    clearError: () => void;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
    documents: [],
    activeDocumentId: null,
    isUploading: false,
    uploadProgress: '',
    error: null,

    loadDocuments: async () => {
        try {
            const data = await fetchDocuments();
            set({ documents: data.documents, error: null });
        } catch (err: any) {
            set({ error: err.message });
        }
    },

    upload: async (file: File) => {
        set({ isUploading: true, uploadProgress: 'Uploading...', error: null });
        try {
            set({ uploadProgress: 'Processing document...' });
            const res = await uploadDocument(file);
            if (res.success && res.document) {
                set((state) => ({
                    documents: [res.document!, ...state.documents],
                    activeDocumentId: res.document!.id,
                    uploadProgress: 'Done!',
                }));
            }
        } catch (err: any) {
            set({ error: err.message });
        } finally {
            set({ isUploading: false });
            setTimeout(() => set({ uploadProgress: '' }), 2000);
        }
    },

    removeDocument: async (id: string) => {
        try {
            await deleteDocument(id);
            set((state) => ({
                documents: state.documents.filter((d) => d.id !== id),
                activeDocumentId:
                    state.activeDocumentId === id ? null : state.activeDocumentId,
            }));
        } catch (err: any) {
            set({ error: err.message });
        }
    },

    setActiveDocument: (id) => set({ activeDocumentId: id }),
    clearError: () => set({ error: null }),
}));
