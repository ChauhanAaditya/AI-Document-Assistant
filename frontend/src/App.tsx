import { useEffect } from 'react';
import { useDocumentStore } from '@/stores/useDocumentStore';
import { DocumentUpload } from '@/components/DocumentUpload';
import { DocumentList } from '@/components/DocumentList';
import { ChatInterface } from '@/components/ChatInterface';
import { Sparkles, X } from 'lucide-react';

export default function App() {
    const { error, clearError } = useDocumentStore();

    return (
        <div className="h-screen flex bg-background overflow-hidden">
            {/* ── Sidebar ── */}
            <aside className="w-[340px] shrink-0 border-r border-border/50 flex flex-col glass">
                {/* Logo / Brand */}
                <div className="px-5 py-5 border-b border-border/50">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="absolute inset-0 bg-primary/30 rounded-lg blur-md" />
                            <div className="relative bg-primary/10 border border-primary/30 rounded-lg p-2">
                                <Sparkles className="h-5 w-5 text-primary" />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-base font-bold gradient-text">RAG Chat</h1>
                            <p className="text-[10px] text-muted-foreground">AI Document Assistant</p>
                        </div>
                    </div>
                </div>

                {/* Upload */}
                <div className="p-4">
                    <DocumentUpload />
                </div>

                {/* Document list */}
                <div className="flex-1 flex flex-col overflow-hidden px-4 pb-4">
                    <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        Documents
                    </h2>
                    <DocumentList />
                </div>

                {/* Global error */}
                {error && (
                    <div className="mx-4 mb-4 bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2 text-xs text-destructive flex items-center gap-2">
                        <span className="flex-1 line-clamp-2">{error}</span>
                        <button onClick={clearError} className="shrink-0">
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                )}
            </aside>

            {/* ── Main Chat Area ── */}
            <main className="flex-1 flex flex-col min-w-0">
                <ChatInterface />
            </main>
        </div>
    );
}
