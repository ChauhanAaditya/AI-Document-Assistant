import { useEffect } from 'react';
import { useDocumentStore } from '@/stores/useDocumentStore';
import { useChatStore } from '@/stores/useChatStore';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { FileText, Trash2, Hash, Clock } from 'lucide-react';

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const FILE_TYPE_COLORS: Record<string, string> = {
    pdf: 'text-red-400',
    docx: 'text-blue-400',
    txt: 'text-emerald-400',
};

export function DocumentList() {
    const { documents, activeDocumentId, setActiveDocument, removeDocument, loadDocuments } = useDocumentStore();
    const { clearChat } = useChatStore();

    useEffect(() => {
        loadDocuments();
    }, [loadDocuments]);

    const handleSelect = (id: string) => {
        if (activeDocumentId !== id) {
            setActiveDocument(id);
            clearChat();
        }
    };

    if (documents.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No documents yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Upload a file to get started</p>
            </div>
        );
    }

    return (
        <ScrollArea className="flex-1">
            <div className="space-y-2 pr-2">
                {documents.map((doc) => {
                    const isActive = doc.id === activeDocumentId;
                    return (
                        <button
                            key={doc.id}
                            onClick={() => handleSelect(doc.id)}
                            className={`
                w-full text-left p-3 rounded-lg transition-all duration-200 group
                ${isActive
                                    ? 'bg-primary/10 border border-primary/30 glow-sm'
                                    : 'hover:bg-secondary/60 border border-transparent'
                                }
              `}
                            id={`doc-item-${doc.id}`}
                        >
                            <div className="flex items-start gap-3">
                                <FileText className={`h-5 w-5 mt-0.5 shrink-0 ${FILE_TYPE_COLORS[doc.file_type] || 'text-muted-foreground'}`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{doc.filename}</p>
                                    <div className="flex items-center gap-2 mt-1.5">
                                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                            {doc.file_type.toUpperCase()}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                            <Hash className="h-2.5 w-2.5" />{doc.chunk_count} chunks
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 mt-1">
                                        <Clock className="h-2.5 w-2.5 text-muted-foreground/60" />
                                        <span className="text-[10px] text-muted-foreground/60">{formatDate(doc.uploaded_at)}</span>
                                        <span className="text-[10px] text-muted-foreground/60 ml-auto">{formatFileSize(doc.file_size)}</span>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 hover:bg-destructive/20 hover:text-destructive"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeDocument(doc.id);
                                    }}
                                    id={`delete-doc-${doc.id}`}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </button>
                    );
                })}
            </div>
        </ScrollArea>
    );
}
