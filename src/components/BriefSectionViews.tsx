import { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import type {
  ClarificationQuestion,
  ConfirmedDetail,
  DeliverableItem,
  MissingDecision,
  UnclearWording,
} from '../types/brief.ts';

interface ConfirmedSectionProps {
  items: ConfirmedDetail[];
  onChange: (items: ConfirmedDetail[]) => void;
}

export function ConfirmedSection({ items, onChange }: ConfirmedSectionProps) {
  const [newFact, setNewFact] = useState('');

  const handleAdd = () => {
    const trimmed = newFact.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `conf-${Date.now()}`,
        category: 'Feature',
        statement: trimmed,
        sourceQuote: trimmed,
      },
    ]);
    setNewFact('');
  };

  return (
    <div className="rounded-xl border border-[#312854] bg-[#161229] p-4 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-white">
            <span className="font-mono text-[#F5C451] mr-1.5">01.</span>
            Confirmed Requirements
          </h3>
          <span className="text-xs font-mono tabular-nums text-emerald-400 whitespace-nowrap">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            No confirmed requirements extracted yet. Add verified facts below.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#2B234A] bg-[#0F0C1D] px-3 py-2.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    aria-label="Confirmed requirement"
                    value={item.statement}
                    onChange={(e) =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id ? { ...i, statement: e.target.value } : i
                        )
                      )
                    }
                    className="w-full text-xs font-medium text-slate-100 bg-transparent focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    Quoted “{item.sourceQuote}”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                  aria-label="Remove confirmed requirement"
                  className="text-slate-500 hover:text-red-400 p-1 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-[#292147] flex items-center gap-2">
        <input
          type="text"
          value={newFact}
          onChange={(e) => setNewFact(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add confirmed fact..."
          className="flex-1 min-w-0 text-xs bg-[#0B0916] border border-[#342A5B] rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newFact.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#4C1D95] border border-[#6D28D9] rounded-lg hover:bg-[#5B21B6] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}

interface UnclearSectionProps {
  items: UnclearWording[];
  highlightedPhrase?: string | null;
  onChange: (items: UnclearWording[]) => void;
}

export function UnclearSection({
  items,
  highlightedPhrase,
  onChange,
}: UnclearSectionProps) {
  const openCount = items.filter((i) => !i.resolved).length;

  return (
    <div className="rounded-xl border border-[#312854] bg-[#161229] p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-white">
          <span className="font-mono text-[#F5C451] mr-1.5">02.</span>
          Unclear Wording
        </h3>
        <span className="text-xs font-mono tabular-nums text-[#F5C451] whitespace-nowrap">
          {openCount} open
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-3">
          No ambiguous phrasing detected in this message.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isHighlighted =
              highlightedPhrase &&
              item.phrase.toLowerCase() === highlightedPhrase.toLowerCase();

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3 transition-colors ${
                  isHighlighted
                    ? 'border-[#F5C451] bg-[#F5C451]/10'
                    : item.resolved
                      ? 'border-[#272044] bg-[#0F0C1D]/70 opacity-75'
                      : 'border-[#332959] bg-[#0F0C1D]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#F8D57E]">
                    “{item.phrase}”
                  </span>
                  {item.resolved && (
                    <span className="text-[11px] font-medium text-emerald-400">
                      Resolved
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {item.reason}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Clarification for ${item.phrase}`}
                    value={item.resolutionNote}
                    onChange={(e) =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id
                            ? { ...i, resolutionNote: e.target.value }
                            : i
                        )
                      )
                    }
                    placeholder="Client clarified as..."
                    className="flex-1 min-w-0 text-xs bg-[#0A0814] border border-[#342A5B] rounded-md px-2.5 py-1.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id ? { ...i, resolved: !i.resolved } : i
                        )
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-100 bg-[#261B47] border border-[#43317A] rounded-md hover:bg-[#352463] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface MissingSectionProps {
  items: MissingDecision[];
  onChange: (items: MissingDecision[]) => void;
}

export function MissingSection({ items, onChange }: MissingSectionProps) {
  const openCount = items.filter((i) => !i.resolved).length;

  return (
    <div className="rounded-xl border border-[#312854] bg-[#161229] p-4">
      <div className="flex items-center justify-between gap-2 mb-1">
        <h3 className="text-sm font-semibold text-white">
          <span className="font-mono text-[#F5C451] mr-1.5">03.</span>
          Missing Decisions (Do Not Guess)
        </h3>
        <span className="text-xs font-mono tabular-nums text-[#F5C451] whitespace-nowrap">
          {openCount} missing
        </span>
      </div>
      <p className="text-xs text-slate-400 mb-3">
        These essential details are absent from the client’s message. Record their answer once received to confirm them.
      </p>

      {items.length === 0 ? (
        <p className="text-xs text-emerald-400 py-2">
          All key scoping decisions are accounted for.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border p-3 transition-colors ${
                item.resolved
                  ? 'border-emerald-500/35 bg-emerald-500/5'
                  : 'border-[#2D244F] bg-[#0F0C1D]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  {item.topic}
                </span>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap ${
                    item.resolved ? 'text-emerald-400' : 'text-[#F5C451]'
                  }`}
                >
                  {item.resolved ? 'Confirmed' : 'Awaiting client answer'}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-200 mt-1">
                {item.headline}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{item.impact}</p>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`Answer for ${item.topic}`}
                  value={item.decisionNote}
                  onChange={(e) =>
                    onChange(
                      items.map((i) =>
                        i.id === item.id
                          ? { ...i, decisionNote: e.target.value }
                          : i
                      )
                    )
                  }
                  placeholder="Record client's answer here once confirmed..."
                  className="flex-1 min-w-0 text-xs bg-[#0A0814] border border-[#342A5B] rounded-md px-2.5 py-1.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange(
                      items.map((i) =>
                        i.id === item.id ? { ...i, resolved: !i.resolved } : i
                      )
                    )
                  }
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-100 bg-[#261B47] border border-[#43317A] rounded-md hover:bg-[#352463] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.resolved ? 'Reopen' : 'Confirm +'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface DeliverablesSectionProps {
  items: DeliverableItem[];
  onChange: (items: DeliverableItem[]) => void;
}

export function DeliverablesSection({ items, onChange }: DeliverablesSectionProps) {
  const [newTitle, setNewTitle] = useState('');
  const doneCount = items.filter((i) => i.completed).length;

  const handleAdd = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `deliv-${Date.now()}`,
        title: trimmed,
        category: 'Scope',
        description: 'Added deliverable item.',
        status: 'Pending client answer',
        completed: false,
      },
    ]);
    setNewTitle('');
  };

  return (
    <div className="rounded-xl border border-[#312854] bg-[#161229] p-4">
      <div className="flex items-center justify-between gap-2 mb-1">
        <h3 className="text-sm font-semibold text-white">
          <span className="font-mono text-[#F5C451] mr-1.5">04.</span>
          Deliverables Checklist
        </h3>
        <span className="text-xs font-mono tabular-nums text-purple-200 whitespace-nowrap">
          {doneCount}/{items.length} done
        </span>
      </div>
      <p className="text-xs text-slate-400 mb-3">
        Deliverable statuses stay blocked until pending client answers are confirmed.
      </p>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-[#2D244F] bg-[#0F0C1D] px-3 py-2.5 flex items-center justify-between gap-3"
          >
            <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={item.completed}
                onChange={(e) =>
                  onChange(
                    items.map((i) =>
                      i.id === item.id ? { ...i, completed: e.target.checked } : i
                    )
                  )
                }
                className="h-3.5 w-3.5 rounded border-[#43317A] bg-[#0A0814] accent-[#F5C451] cursor-pointer shrink-0"
              />
              <span
                className={`text-xs truncate ${
                  item.completed ? 'line-through text-slate-500' : 'text-slate-100'
                }`}
              >
                {item.title}
              </span>
            </label>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onChange(
                    items.map((i) =>
                      i.id === item.id
                        ? {
                            ...i,
                            status:
                              i.status === 'Confirmed'
                                ? 'Pending client answer'
                                : 'Confirmed',
                          }
                        : i
                    )
                  )
                }
                className={`text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  item.status === 'Confirmed' ? 'text-emerald-400' : 'text-[#F5C451]'
                }`}
              >
                {item.status}
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                aria-label="Remove deliverable"
                className="text-slate-500 hover:text-red-400 p-0.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-[#292147] flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add deliverable item..."
          className="flex-1 min-w-0 text-xs bg-[#0B0916] border border-[#342A5B] rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newTitle.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#4C1D95] border border-[#6D28D9] rounded-lg hover:bg-[#5B21B6] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}

interface QuestionsSectionProps {
  items: ClarificationQuestion[];
  onChange: (items: ClarificationQuestion[]) => void;
  onCopyQuestions: () => void;
  questionsCopied: boolean;
}

export function QuestionsSection({
  items,
  onChange,
  onCopyQuestions,
  questionsCopied,
}: QuestionsSectionProps) {
  const [newQuestion, setNewQuestion] = useState('');

  const handleAdd = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `q-${Date.now()}`,
        topic: 'Custom Question',
        question: trimmed,
        linkedSource: 'Added manually',
        included: true,
        answered: false,
        answerNote: '',
      },
    ]);
    setNewQuestion('');
  };

  return (
    <div className="rounded-xl border border-[#312854] bg-[#161229] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              <span className="font-mono text-[#F5C451] mr-1.5">05.</span>
              Questions for the Client
            </h3>
            <span className="text-xs font-mono tabular-nums text-purple-200">
              {items.length} questions
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Edit or uncheck any question below, then copy to send by email or chat.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#180E2E] bg-gradient-to-r from-[#F5C451] to-[#E5A93B] hover:from-[#F8D06B] hover:to-[#F0B849] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 shadow-sm"
        >
          {questionsCopied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Copied Questions
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Questions
            </>
          )}
        </button>
      </div>

      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className={`rounded-lg border p-3 transition-colors ${
              item.included
                ? 'border-[#2D244F] bg-[#0F0C1D]'
                : 'border-[#231C3E] bg-[#0B0916] opacity-60'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="flex items-center gap-2 text-[11px] font-medium text-purple-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.included}
                  onChange={(e) =>
                    onChange(
                      items.map((q) =>
                        q.id === item.id ? { ...q, included: e.target.checked } : q
                      )
                    )
                  }
                  className="h-3.5 w-3.5 rounded border-[#43317A] bg-[#0A0814] accent-[#F5C451] cursor-pointer"
                />
                <span>
                  Question {idx + 1} · {item.topic}
                </span>
              </label>

              <button
                type="button"
                onClick={() => onChange(items.filter((q) => q.id !== item.id))}
                aria-label={`Remove question ${idx + 1}`}
                className="text-slate-500 hover:text-red-400 p-0.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <input
              type="text"
              aria-label={`Question ${idx + 1} text`}
              value={item.question}
              onChange={(e) =>
                onChange(
                  items.map((q) =>
                    q.id === item.id ? { ...q, question: e.target.value } : q
                  )
                )
              }
              className="w-full text-xs text-slate-100 bg-[#0A0814] border border-[#2D244F] rounded-md px-2.5 py-2 focus:outline-none focus:border-[#F5C451]"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-[#292147] flex items-center gap-2">
        <input
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add your own client question..."
          className="flex-1 min-w-0 text-xs bg-[#0B0916] border border-[#342A5B] rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newQuestion.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#4C1D95] border border-[#6D28D9] rounded-lg hover:bg-[#5B21B6] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}
