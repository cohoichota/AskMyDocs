import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';

export function CitationBadge({ citation, index }) {
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <button className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/50 text-xs text-slate-300 transition-colors cursor-pointer">
          <span className="text-primary font-medium">[{index}]</span>
          <span className="truncate max-w-[150px]">{citation.documentName}</span>
          {citation.page && <span className="text-slate-500">p.{citation.page}</span>}
        </button>
      </HoverCardTrigger>
      <HoverCardContent className="w-80 bg-background/95 backdrop-blur-xl border-white/10 text-sm shadow-2xl z-50">
        <div className="space-y-2">
          <h4 className="font-medium text-white flex items-center gap-2">
            <span className="text-primary">[{index}]</span> {citation.documentName}
          </h4>
          <p className="text-slate-400 leading-relaxed italic border-l-2 border-primary/30 pl-3">
            &quot;{citation.excerpt}&quot;
          </p>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
            Relevance Score: {(citation.score * 100).toFixed(1)}%
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
