'use client';

import { useDocuments } from '@/hooks/useDocuments';
import { UploadDropzone } from './UploadDropzone';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, Loader2, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function DocumentPanel() {
  const { documents, deleteDoc } = useDocuments();

  const getStatusIcon = (status) => {
    switch (status) {
      case 'READY': return <CheckCircle2 size={14} className="text-emerald-400" />;
      case 'PENDING':
      case 'PROCESSING': return <Loader2 size={14} className="text-cyan-400 animate-spin" />;
      case 'ERROR': return <AlertCircle size={14} className="text-red-400" />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden gap-4">
      <UploadDropzone />
      
      <ScrollArea className="flex-1 -mx-2 px-2">
        <div className="space-y-2">
          {documents.map(doc => (
            <div key={doc.id} className="group relative bg-white/5 border border-white/10 rounded-lg p-3 hover:bg-white/10 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 overflow-hidden flex-1">
                  <FileText size={16} className="text-primary flex-shrink-0" />
                  <span className="text-sm text-slate-200 truncate">{doc.name}</span>
                </div>
                <div className="flex-shrink-0 pt-0.5">
                  {getStatusIcon(doc.status)}
                </div>
              </div>
              
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-slate-500">
                  {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                  {doc.pageCount ? ` • ${doc.pageCount} pgs` : ''}
                </span>
                
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-400 hover:bg-red-400/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDoc(doc.id);
                  }}
                >
                  <Trash2 size={12} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
