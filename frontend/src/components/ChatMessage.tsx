import React from 'react';
import { ChatMessage as ChatMessageType } from '@/stores/useChatStore';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Bot, User, FileSearch, ChevronRight, ShieldCheck } from 'lucide-react';

interface ChatMessageProps {
    message: ChatMessageType;
    onFollowUp?: (question: string) => void;
}

const confidenceConfig: Record<string, { variant: 'success' | 'warning' | 'destructive'; label: string }> = {
    high: { variant: 'success', label: 'High Confidence' },
    medium: { variant: 'warning', label: 'Medium Confidence' },
    low: { variant: 'destructive', label: 'Low Confidence' },
};

export function ChatMessage({ message, onFollowUp }: ChatMessageProps) {
    const isUser = message.role === 'user';

    return (
        <div
            className={`flex gap-3 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}
            id={`chat-msg-${message.id}`}
        >
            {/* Avatar */}
            <div
                className={`
          shrink-0 h-8 w-8 rounded-full flex items-center justify-center
          ${isUser
                        ? 'bg-primary/20 text-primary'
                        : 'bg-gradient-to-br from-violet-500/20 to-indigo-500/20 text-violet-400'
                    }
        `}
            >
                {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>

            {/* Message body */}
            <div className={`flex flex-col gap-2 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                    className={`
            rounded-2xl px-4 py-3 text-sm leading-relaxed
            ${isUser
                            ? 'bg-primary text-primary-foreground rounded-br-md'
                            : 'glass rounded-bl-md'
                        }
          `}
                >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                </div>

                {/* Confidence badge */}
                {message.confidence && !isUser && (
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="h-3 w-3 text-muted-foreground" />
                        <Badge variant={confidenceConfig[message.confidence]?.variant || 'secondary'} className="text-[10px]">
                            {confidenceConfig[message.confidence]?.label || message.confidence}
                        </Badge>
                    </div>
                )}

                {/* Sources */}
                {message.sources && message.sources.length > 0 && (
                    <Card className="w-full bg-secondary/40 border-border/30 p-3">
                        <div className="flex items-center gap-1.5 mb-2">
                            <FileSearch className="h-3.5 w-3.5 text-primary" />
                            <span className="text-xs font-medium text-muted-foreground">Sources</span>
                        </div>
                        <div className="space-y-2">
                            {message.sources.map((src, i) => (
                                <div key={i} className="text-xs text-muted-foreground bg-background/40 rounded-md p-2">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant="outline" className="text-[9px] px-1 py-0">
                                            {src.page ? `Page ${src.page}` : `Chunk ${src.chunk_index}`}
                                        </Badge>
                                        {src.relevance_score !== null && (
                                            <span className="text-[9px] text-muted-foreground/70">
                                                {(src.relevance_score * 100).toFixed(0)}% match
                                            </span>
                                        )}
                                    </div>
                                    <p className="line-clamp-2">{src.content}</p>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Follow-up questions */}
                {message.followUpQuestions && message.followUpQuestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                        {message.followUpQuestions.map((q, i) => (
                            <button
                                key={i}
                                onClick={() => onFollowUp?.(q)}
                                className="
                  flex items-center gap-1 text-[11px] text-primary/80 bg-primary/5
                  border border-primary/20 rounded-full px-3 py-1
                  hover:bg-primary/10 hover:border-primary/40 transition-all duration-200
                "
                                id={`follow-up-${message.id}-${i}`}
                            >
                                <ChevronRight className="h-3 w-3" />
                                {q}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
