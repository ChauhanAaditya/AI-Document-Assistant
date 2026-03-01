import React, { useCallback, useState, useRef } from 'react';
import { useDocumentStore } from '@/stores/useDocumentStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, FileText, Loader2, CheckCircle2 } from 'lucide-react';

export function DocumentUpload() {
    const { upload, isUploading, uploadProgress } = useDocumentStore();
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFile = useCallback(
        (file: File) => {
            const ext = file.name.split('.').pop()?.toLowerCase();
            if (!['pdf', 'docx', 'txt'].includes(ext || '')) {
                alert('Unsupported file type. Please upload PDF, DOCX, or TXT files.');
                return;
            }
            upload(file);
        },
        [upload]
    );

    const onDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
        },
        [handleFile]
    );

    const onDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const onDragLeave = useCallback(() => setIsDragging(false), []);

    const onFileSelect = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
        },
        [handleFile]
    );

    return (
        <Card
            className={`
        border-dashed border-2 transition-all duration-300 cursor-pointer
        ${isDragging
                    ? 'border-primary bg-primary/5 glow-md scale-[1.02]'
                    : 'border-border/50 hover:border-primary/50 hover:bg-card/80'
                }
        ${isUploading ? 'pointer-events-none opacity-70' : ''}
      `}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            id="document-upload-zone"
        >
            <CardContent className="flex flex-col items-center justify-center py-8 gap-3">
                {isUploading ? (
                    <>
                        <Loader2 className="h-10 w-10 text-primary animate-spin" />
                        <p className="text-sm text-muted-foreground animate-pulse">
                            {uploadProgress}
                        </p>
                    </>
                ) : uploadProgress === 'Done!' ? (
                    <>
                        <CheckCircle2 className="h-10 w-10 text-emerald-400 animate-slide-up" />
                        <p className="text-sm text-emerald-400">Upload complete!</p>
                    </>
                ) : (
                    <>
                        <div className="relative">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse-glow" />
                            <Upload className="h-10 w-10 text-primary relative z-10" />
                        </div>
                        <div className="text-center">
                            <p className="text-sm font-medium text-foreground">
                                Drop your document here
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                PDF, DOCX, or TXT — up to 50MB
                            </p>
                        </div>
                        <Button variant="secondary" size="sm" className="mt-1">
                            <FileText className="h-4 w-4 mr-1" />
                            Browse Files
                        </Button>
                    </>
                )}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={onFileSelect}
                    className="hidden"
                    id="file-upload-input"
                />
            </CardContent>
        </Card>
    );
}
