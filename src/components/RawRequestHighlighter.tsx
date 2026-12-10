import type { ReactNode } from 'react';
import type { ConfirmedDetail, UnclearWording } from '../types/brief.ts';

interface RawRequestHighlighterProps {
  text: string;
  confirmedItems: ConfirmedDetail[];
  unclearItems: UnclearWording[];
  onSelectPhrase?: (phrase: string) => void;
}

interface TokenMatch {
  term: string;
  kind: 'confirmed' | 'unclear';
}

export function RawRequestHighlighter({
  text,
  confirmedItems,
  unclearItems,
  onSelectPhrase,
}: RawRequestHighlighterProps) {
  if (!text.trim()) {
    return (
      <p className="text-sm text-slate-400 italic">
        Paste a client message above to inspect quoted facts and unclear terms verbatim.
      </p>
    );
  }

  const tokens: TokenMatch[] = [];
  const seenTerms = new Set<string>();

  for (const item of unclearItems) {
    if (item.resolved) continue;
    const term = item.phrase.trim();
    if (!term || seenTerms.has(term.toLowerCase())) continue;
    seenTerms.add(term.toLowerCase());
    tokens.push({ term, kind: 'unclear' });
  }

  for (const item of confirmedItems) {
    const term = item.sourceQuote.trim();
    if (!term || term.length > 35 || seenTerms.has(term.toLowerCase())) continue;
    seenTerms.add(term.toLowerCase());
    tokens.push({ term, kind: 'confirmed' });
  }

  tokens.sort((a, b) => b.term.length - a.term.length);

  if (tokens.length === 0) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
        “{text}”
      </div>
    );
  }

  const escaped = tokens.map((t) =>
    t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const matcher = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(matcher);

  const nodes: ReactNode[] = parts.map((part, idx) => {
    const match = tokens.find((t) => t.term.toLowerCase() === part.toLowerCase());
    if (!match) {
      return <span key={idx}>{part}</span>;
    }

    if (match.kind === 'confirmed') {
      return (
        <span
          key={idx}
          title="Confirmed in client text"
          className="inline rounded border border-emerald-400/45 bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300 font-medium"
        >
          {part}
        </span>
      );
    }

    return (
      <button
        key={idx}
        type="button"
        onClick={() => onSelectPhrase?.(match.term)}
        title={`Unclear wording: "${part}"`}
        className="inline rounded border border-[#F5C451]/60 bg-[#F5C451]/15 px-1.5 py-0.5 text-[#F8D57E] font-medium hover:bg-[#F5C451]/25 transition-colors cursor-pointer"
      >
        {part}
      </button>
    );
  });

  return (
    <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
      “{nodes}”
    </div>
  );
}
