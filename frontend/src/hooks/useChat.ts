import { useState, useCallback } from 'react';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';

export function useChat(sessionId) {
  const { messages, addMessage, updateLastMessage, setIsStreaming, activeSessionId } = useChatStore();
  const token = useAuthStore(state => state.accessToken);
  const [error, setError] = useState(null);

  const sendMessage = useCallback(async (text, options: { model?: string, overrideSessionId?: string } = {}) => {
    const { model = 'gemini', overrideSessionId } = options;
    const activeId = overrideSessionId || sessionId;
    if (!text.trim() || !activeId) return;
    
    // Optimistically add user message
    addMessage({ role: 'USER', content: text });
    // Add empty assistant message that will be populated via stream
    addMessage({ role: 'ASSISTANT', content: '', citations: [] });
    
    setIsStreaming(true);
    setError(null);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/${activeId}/message`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: text, model })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let done = false;
      
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const events = chunk.split('\n\n').filter(Boolean);
          
          for (const event of events) {
            if (event.startsWith('data: ')) {
              const dataStr = event.slice(6);
              try {
                const data = JSON.parse(dataStr);
                
                if (data.type === 'chunk') {
                  updateLastMessage((msg) => ({ content: msg.content + data.text }));
                } else if (data.type === 'citations') {
                  updateLastMessage({ citations: data.citations });
                } else if (data.type === 'error') {
                  setError(data.message);
                } else if (data.type === 'done') {
                  // Stream finished
                }
              } catch (e) {
                console.error('Error parsing SSE data', e, dataStr);
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('Chat error:', err);
      setError(err.message);
      updateLastMessage({ content: 'An error occurred while getting the response.' });
    } finally {
      setIsStreaming(false);
    }
  }, [sessionId, addMessage, updateLastMessage, setIsStreaming, token]);

  return { messages, sendMessage, isStreaming: useChatStore(state => state.isStreaming), error };
}
