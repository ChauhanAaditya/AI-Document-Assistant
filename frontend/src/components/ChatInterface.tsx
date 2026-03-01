import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useDocumentStore } from '@/stores/useDocumentStore';
import { useChatStore } from '@/stores/useChatStore';
import { ChatMessage } from '@/components/ChatMessage';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2, MessageSquarePlus, Sparkles, FileQuestion } from 'lucide-react';

export function ChatInterface() {
    const { activeDocumentId, documents } = useDocumentStore();
    const { messages, isLoading, error, sendMessage, clearError } = useChatStore();
    const [input, setInput] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const activeDoc = documents.find((d) => d.id === activeDocumentId);

    // Auto-scroll on new messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const handleSend = useCallback(async () => {
        const question = input.trim();
        if (!question || !activeDocumentId || isLoading) return;
        setInput('');
        await sendMessage(question, activeDocumentId);
        inputRef.current?.focus();
    }, [input, activeDocumentId, isLoading, sendMessage]);

    const handleFollowUp = useCallback(
        (question: string) => {
            if (!activeDocumentId || isLoading) return;
            sendMessage(question, activeDocumentId);
        },
        [activeDocumentId, isLoading, sendMessage]
    );

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // No document selected
    if (!activeDocumentId) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
                <div className="relative mb-6">
                    <div className="absolute inset-0 bg-primary/10 rounded-full blur-3xl scale-150" />
                    <div className="relative bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-border/50 rounded-3xl p-8">
                        <Sparkles className="h-16 w-16 text-primary mx-auto mb-4" />
                    </div>
                </div>
                <h2 className="text-2xl font-bold gradient-text mb-2">RAG Chat</h2>
                <p className="text-muted-foreground max-w-md">
                    Upload a document and select it to start an AI-powered conversation.
                    Ask questions, get answers with source citations, and explore your documents intelligently.
                </p>
                <div className="flex gap-3 mt-6">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground/70 bg-secondary/40 rounded-full px-4 py-2">
                        <FileQuestion className="h-3.5 w-3.5" /> PDF
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground/70 bg-secondary/40 rounded-full px-4 py-2">
                        <FileQuestion className="h-3.5 w-3.5" /> DOCX
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground/70 bg-secondary/40 rounded-full px-4 py-2">
                        <FileQuestion className="h-3.5 w-3.5" /> TXT
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full">
            {/* Header */}
            <div className="px-6 py-4 border-b border-border/50 glass">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <div>
                            <h3 className="text-sm font-semibold truncate max-w-[300px]">
                                {activeDoc?.filename || 'Document'}
                            </h3>
                            <p className="text-[10px] text-muted-foreground">
                                {activeDoc?.chunk_count} chunks • {activeDoc?.file_type.toUpperCase()}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => useChatStore.getState().clearChat()}
                        className="text-xs text-muted-foreground"
                        id="clear-chat-btn"
                    >
                        <MessageSquarePlus className="h-3.5 w-3.5 mr-1" />
                        New Chat
                    </Button>
                </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4">
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
                        <Sparkles className="h-10 w-10 text-primary/40 mb-3" />
                        <p className="text-sm text-muted-foreground">
                            Ask anything about <span className="text-foreground font-medium">"{activeDoc?.filename}"</span>
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1">
                            Powered by Gemini with source citations
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {messages.map((msg) => (
                            <ChatMessage key={msg.id} message={msg} onFollowUp={handleFollowUp} />
                        ))}
                        {isLoading && (
                            <div className="flex gap-3 animate-slide-up">
                                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center">
                                    <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
                                </div>
                                <div className="glass rounded-2xl rounded-bl-md px-4 py-3">
                                    <div className="flex gap-1.5">
                                        <div className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Error */}
            {error && (
                <div className="px-6 py-2">
                    <div className="bg-destructive/10 border border-destructive/30 rounded-lg px-4 py-2 text-xs text-destructive flex items-center justify-between">
                        <span>{error}</span>
                        <button onClick={clearError} className="text-destructive hover:text-destructive/80 font-medium">
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            {/* Input */}
            <div className="px-6 py-4 border-t border-border/50">
                <div className="flex gap-2">
                    <div className="flex-1 relative">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask a question about this document..."
                            disabled={isLoading}
                            className="
                w-full h-12 px-4 rounded-xl
                bg-secondary/60 border border-border/50
                text-sm text-foreground placeholder:text-muted-foreground/50
                focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50
                transition-all duration-200
                disabled:opacity-50
              "
                            id="chat-input"
                        />
                    </div>
                    <Button
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                        size="icon"
                        className="h-12 w-12 rounded-xl shrink-0"
                        id="send-message-btn"
                    >
                        {isLoading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Send className="h-5 w-5" />
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
