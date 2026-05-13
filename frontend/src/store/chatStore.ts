import { create } from 'zustand';

export interface Message {
  role: 'USER' | 'ASSISTANT';
  content: string;
  citations?: any[];
}

export interface Session {
  id: string;
  title: string;
}

interface ChatState {
  activeSessionId: string | null;
  sessions: Session[];
  messages: Message[];
  isStreaming: boolean;
  
  setActiveSessionId: (id: string | null) => void;
  setSessions: (sessions: Session[]) => void;
  setMessages: (messages: Message[]) => void;
  
  addMessage: (message: Message) => void;
  updateLastMessage: (updater: Partial<Message> | ((msg: Message) => Partial<Message>)) => void;
  
  setIsStreaming: (isStreaming: boolean) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  activeSessionId: null,
  sessions: [],
  messages: [],
  isStreaming: false,
  
  setActiveSessionId: (id) => set({ activeSessionId: id, messages: [] }),
  setSessions: (sessions) => set({ sessions }),
  setMessages: (messages) => set({ messages }),
  
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  
  updateLastMessage: (updater) => set((state) => {
    if (state.messages.length === 0) return state;
    const newMessages = [...state.messages];
    const lastIdx = newMessages.length - 1;
    const currentMsg = newMessages[lastIdx];
    
    const updates = typeof updater === 'function' ? updater(currentMsg) : updater;
    newMessages[lastIdx] = { ...currentMsg, ...updates };
    
    return { messages: newMessages };
  }),
  
  setIsStreaming: (isStreaming) => set({ isStreaming }),
}));
