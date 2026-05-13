'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useChatStore } from '@/store/chatStore';
import api from '@/lib/api';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { Loader2 } from 'lucide-react';

export default function ChatSessionPage({ params }) {
  const { sessionId } = params;
  const { setActiveSessionId, setMessages } = useChatStore();

  const { data, isLoading } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: async () => {
      const res = await api.get(`/sessions/${sessionId}`);
      return res.data.session;
    }
  });

  useEffect(() => {
    setActiveSessionId(sessionId);
    if (data?.messages) {
      setMessages(data.messages);
    }
  }, [sessionId, data, setActiveSessionId, setMessages]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-transparent">
      <div className="px-6 py-4 border-b border-white/10 glass z-10">
        <h2 className="text-lg font-medium text-white">{data?.title || 'Chat'}</h2>
      </div>
      <ChatWindow sessionId={sessionId} initialModel={data?.model} />
    </div>
  );
}
