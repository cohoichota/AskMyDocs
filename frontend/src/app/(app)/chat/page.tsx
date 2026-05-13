'use client';

import { useChatStore } from '@/store/chatStore';
import { useEffect } from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';

export default function NewChatPage() {
  const { setActiveSessionId } = useChatStore();

  useEffect(() => {
    setActiveSessionId(null);
  }, [setActiveSessionId]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-transparent">
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6 glow">
            <span className="text-2xl">✨</span>
          </div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">How can I help you today?</h2>
          <p className="text-slate-400">
            Upload documents to the knowledge base and start asking questions. I&apos;ll ground my answers in your specific files.
          </p>
        </div>
      </div>
      <ChatWindow sessionId={null} />
    </div>
  );
}
