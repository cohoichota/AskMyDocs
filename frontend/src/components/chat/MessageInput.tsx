'use client';

import { useState } from 'react';
import { SendHorizonal, Cpu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function MessageInput({ onSend, disabled, sessionId, initialModel }) {
  const [input, setInput] = useState('');
  const [model, setModel] = useState(initialModel || 'gemini');
  const { createSession, updateSessionModel } = useSession();
  const router = useRouter();

  const handleModelChange = async (newModel) => {
    setModel(newModel);
    if (sessionId) {
      await updateSessionModel({ id: sessionId, model: newModel });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    
    const currentInput = input;
    setInput('');
    
    if (!sessionId) {
      const session = await createSession({ title: currentInput.substring(0, 30) + '...', documentIds: [], model });
      router.push(`/chat/${session.id}`);
      onSend(currentInput, { overrideSessionId: session.id, model });
    } else {
      onSend(currentInput, { model });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex flex-col items-start gap-2 w-full">
      <div className="flex w-full items-center">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message your documents..."
          disabled={disabled}
          className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 pr-16 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all shadow-[0_0_15px_rgba(0,0,0,0.2)] glass"
        />
        <Button 
          type="submit" 
          size="icon"
          disabled={!input.trim() || disabled}
          className="absolute right-2 rounded-full w-10 h-10 bg-primary hover:bg-primary/90 text-white shadow-[0_0_10px_rgba(124,58,237,0.4)] disabled:opacity-50 disabled:shadow-none transition-all"
        >
          <SendHorizonal size={18} />
        </Button>
      </div>
      
      <div className="px-4 mt-1 opacity-70 hover:opacity-100 transition-opacity">
        <Select value={model} onValueChange={handleModelChange} disabled={disabled}>
          <SelectTrigger className="h-8 border-white/10 bg-white/5 text-xs text-slate-300 w-[140px] rounded-full">
            <Cpu size={14} className="mr-2 text-primary" />
            <SelectValue placeholder="Select Model" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-white/10 text-slate-300">
            <SelectItem value="gemini" className="focus:bg-primary/20">Gemini (Default)</SelectItem>
            <SelectItem value="openai" className="focus:bg-primary/20">OpenAI</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </form>
  );
}
