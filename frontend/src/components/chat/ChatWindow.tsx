'use client';

import { useEffect, useRef } from 'react';
import { useChat } from '@/hooks/useChat';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ChatWindow({ sessionId, initialModel }) {
  const { messages, sendMessage, isStreaming } = useChat(sessionId);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative z-10">
      <ScrollArea className="flex-1 px-4 py-6 md:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg, idx) => (
            <MessageBubble key={idx} message={msg} />
          ))}
          {isStreaming && messages.length > 0 && messages[messages.length - 1].role === 'USER' && (
             <div className="flex justify-start">
               <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3 text-slate-300">
                 <div className="typing-indicator text-primary flex items-center h-5">
                   <span /><span /><span />
                 </div>
               </div>
             </div>
          )}
          <div ref={endRef} className="h-4" />
        </div>
      </ScrollArea>
      <div className="p-4 md:p-6 bg-gradient-to-t from-background to-transparent pt-10">
        <div className="max-w-3xl mx-auto">
          <MessageInput onSend={sendMessage} disabled={isStreaming} sessionId={sessionId} initialModel={initialModel} />
        </div>
      </div>
    </div>
  );
}
