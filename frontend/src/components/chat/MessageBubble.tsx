'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CitationBadge } from './CitationBadge';
import { cn } from '@/lib/utils';
import { Sparkles, User } from 'lucide-react';

export function MessageBubble({ message }) {
  const isUser = message.role === 'USER';
  const citations = typeof message.citations === 'string' ? JSON.parse(message.citations) : message.citations;

  return (
    <div className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
      <div className={cn(
        "flex gap-4 max-w-[85%]",
        isUser ? "flex-row-reverse" : "flex-row"
      )}>
        {/* Avatar */}
        <div className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1",
          isUser ? "bg-cyan-500/20 text-cyan-400" : "bg-primary/20 text-primary glow"
        )}>
          {isUser ? <User size={16} /> : <Sparkles size={16} />}
        </div>

        {/* Bubble */}
        <div className={cn(
          "rounded-2xl px-5 py-4",
          isUser 
            ? "bg-primary text-white rounded-tr-sm shadow-[0_4px_14px_0_rgba(124,58,237,0.39)]" 
            : "glass rounded-tl-sm"
        )}>
          {isUser ? (
            <div className="text-white whitespace-pre-wrap">{message.content}</div>
          ) : (
            <div className="prose prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
              
              {/* Citations */}
              {citations && citations.length > 0 && (
                <div className="mt-6 pt-4 border-t border-white/10">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="text-lg">📎</span> Sources
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {citations.map((cite, idx) => (
                      <CitationBadge key={idx} citation={cite} index={idx + 1} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
