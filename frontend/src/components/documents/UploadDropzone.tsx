'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useDocuments } from '@/hooks/useDocuments';
import { UploadCloud, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function UploadDropzone() {
  const { upload, isUploading } = useDocuments();

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      upload(acceptedFiles);
    }
  }, [upload]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'text/csv': ['.csv'],
      'text/markdown': ['.md']
    },
    maxSize: 20 * 1024 * 1024, // 20MB
    disabled: isUploading
  });

  return (
    <div 
      {...getRootProps()} 
      className={cn(
        "border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200",
        isDragActive ? "border-primary bg-primary/10 scale-[1.02]" : "border-white/20 hover:border-primary/50 hover:bg-white/5",
        isDragReject && "border-red-500 bg-red-500/10",
        isUploading && "opacity-50 cursor-not-allowed pointer-events-none"
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-2">
        {isUploading ? (
          <Loader2 className="h-6 w-6 text-primary animate-spin" />
        ) : (
          <UploadCloud className={cn("h-6 w-6 transition-colors", isDragActive ? "text-primary" : "text-slate-400")} />
        )}
        <div className="text-xs text-slate-300">
          {isUploading ? 'Uploading...' : 'Drop files here or click'}
        </div>
        <div className="text-[10px] text-slate-500">
          PDF, DOCX, TXT, CSV (max 20MB)
        </div>
      </div>
    </div>
  );
}
