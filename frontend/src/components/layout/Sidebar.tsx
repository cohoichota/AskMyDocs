import { DocumentPanel } from '../documents/DocumentPanel';
import { useSession } from '@/hooks/useSession';
import { useChatStore } from '@/store/chatStore';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PlusCircle, MessageSquare, LogOut } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuthStore } from '@/store/authStore';

export function Sidebar() {
  const { sessions, createSession } = useSession();
  const { activeSessionId } = useChatStore();
  const router = useRouter();
  const logout = useAuthStore(state => state.logout);

  const handleNewChat = async () => {
    const session = await createSession({ title: 'New Chat', documentIds: [] });
    router.push(`/chat/${session.id}`);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <>
      <div className="p-4 flex-1 flex flex-col min-h-0">
        <div className="mb-6">
          <Button 
            onClick={handleNewChat} 
            className="w-full justify-start gap-2 bg-primary/20 hover:bg-primary/30 text-primary-foreground border border-primary/30 shadow-[0_0_15px_rgba(124,58,237,0.2)]"
            variant="outline"
          >
            <PlusCircle size={16} />
            <span>New Chat</span>
          </Button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Recent Chats</h3>
          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-1">
              {sessions.map(s => (
                <button
                  key={s.id}
                  onClick={() => router.push(`/chat/${s.id}`)}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${activeSessionId === s.id ? 'bg-primary/20 text-white border border-primary/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                >
                  <MessageSquare size={16} className={activeSessionId === s.id ? 'text-primary' : ''} />
                  <span className="truncate text-sm">{s.title || 'Untitled'}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* Documents Section */}
      <div className="flex-1 flex flex-col min-h-0 p-4 bg-black/20">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Knowledge Base</h3>
        <DocumentPanel />
      </div>

      <div className="p-4 border-t border-white/10">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors w-full"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </>
  );
}
