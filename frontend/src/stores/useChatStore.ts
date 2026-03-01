import { create } from 'zustand';
import { chatWithDocument, ChatResponse, SourceDocument } from '@/lib/api';

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sources?: SourceDocument[];
    confidence?: string;
    followUpQuestions?: string[];
    timestamp: Date;
}

interface ChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    error: string | null;

    // Actions
    sendMessage: (question: string, documentId: string) => Promise<void>;
    clearChat: () => void;
    clearError: () => void;
}

let messageCounter = 0;
const genId = () => `msg_${Date.now()}_${++messageCounter}`;

export const useChatStore = create<ChatState>((set, get) => ({
    messages: [],
    isLoading: false,
    error: null,

    sendMessage: async (question: string, documentId: string) => {
        // Add user message
        const userMsg: ChatMessage = {
            id: genId(),
            role: 'user',
            content: question,
            timestamp: new Date(),
        };

        set((state) => ({
            messages: [...state.messages, userMsg],
            isLoading: true,
            error: null,
        }));

        try {
            const response: ChatResponse = await chatWithDocument(question, documentId);

            const assistantMsg: ChatMessage = {
                id: genId(),
                role: 'assistant',
                content: response.answer,
                sources: response.sources,
                confidence: response.confidence,
                followUpQuestions: response.follow_up_questions,
                timestamp: new Date(),
            };

            set((state) => ({
                messages: [...state.messages, assistantMsg],
                isLoading: false,
            }));
        } catch (err: any) {
            set({ isLoading: false, error: err.message });
        }
    },

    clearChat: () => set({ messages: [], error: null }),
    clearError: () => set({ error: null }),
}));
