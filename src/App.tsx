import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Mail,
  Plus,
  Send,
  Share2,
  X,
} from 'lucide-react';
import {
  ConfirmedSection,
  DeliverablesSection,
  MissingSection,
  QuestionsSection,
  UnclearSection,
} from './components/BriefSectionViews.tsx';
import { RawRequestHighlighter } from './components/RawRequestHighlighter.tsx';
import { COMMON_AMBIGUITIES, SAMPLE_REQUESTS } from './data/sampleRequests.ts';
import type {
  BriefSectionFilter,
  ClarificationQuestion,
  ConfirmedDetail,
  DeliverableItem,
  MissingDecision,
  ProjectBrief,
  UnclearWording,
} from './types/brief.ts';
import {
  formatBriefAsPlainText,
  formatClientQuestionsEmail,
} from './utils/exportBrief.ts';

const BRAND_LOGO_URL = '/src/assets/images/briefready_brand_logo_1796685692600.jpg';

function BriefLayersLogo({
  className = 'w-6 h-6',
  framed = false,
}: {
  className?: string;
  framed?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M24 27L6 18.5L24 10L42 18.5L24 27Z" fill="#6D28D9" opacity="0.95" />
        <path d="M24 34L6 25.5L24 17L42 25.5L24 34Z" fill="#F5C451" opacity="0.95" />
        <path d="M24 41L6 32.5L24 24L42 32.5L24 41Z" fill="#A855F7" opacity="0.88" />
      </svg>
    );
  }

  return (
    <img
      src={BRAND_LOGO_URL}
      alt="BriefReady logo"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain ${
        framed ? 'bg-white rounded-lg p-0.5 ring-1 ring-[#D4AF37]/45' : 'rounded-md'
      }`}
    />
  );
}

const PRINCIPLES = [
  {
    index: '/01',
    title: 'Quote, never guess',
    summary:
      "Every confirmed item links directly back to the client's exact words.",
    detail:
      'If a deliverable, integration, or date is not explicitly written in the request, BriefReady refuses to invent it—keeping your estimate grounded in verifiable scope.',
  },
  {
    index: '/02',
    title: 'Surface unclear wording',
    summary:
      'Words like "modern" or "quickly" become clear open questions.',
    detail:
      'Subjective adjectives and vague timeline words are isolated verbatim so you can turn fuzzy expectations into concrete visual benchmarks and calendar dates.',
  },
  {
    index: '/03',
    title: 'Align before building',
    summary:
      'Copy a clean checklist and question list ready for email or Slack.',
    detail:
      'Deliverables remain marked pending until missing decisions are answered, giving freelancers and small teams calm alignment before kicking off design or code.',
  },
];

const AUDIT_CHECKS = [
  {
    num: '01.',
    title: 'Pages & Structure',
    description:
      'How many pages or screens are needed, and what belongs on each?',
  },
  {
    num: '02.',
    title: 'Core Functionality',
    description:
      'What must visitors actually do—forms, login, payments, or CMS?',
  },
  {
    num: '03.',
    title: 'Content & Assets',
    description:
      'Who supplies the copy, photography, logo, and brand rules—and when?',
  },
  {
    num: '04.',
    title: 'Timeline & Deadlines',
    description:
      'What target date replaces words like "quickly" or "ASAP"?',
  },
  {
    num: '05.',
    title: 'Definition of Done',
    description:
      'How many revision rounds, which devices, and where will it be hosted?',
  },
  {
    num: '06.',
    title: 'Budget & Constraints',
    description:
      'Is there a target budget range so must-have scope can be prioritized?',
  },
];

export default function App() {
  const [rawRequest, setRawRequest] = useState<string>(SAMPLE_REQUESTS[0].text);
  const [clientName, setClientName] = useState<string>(SAMPLE_REQUESTS[0].clientName);
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [sectionFilter, setSectionFilter] = useState<BriefSectionFilter>('all');
  const [viewFormat, setViewFormat] = useState<'brief' | 'plain'>('brief');
  const [highlightedPhrase, setHighlightedPhrase] = useState<string | null>(null);
  const [activePrinciple, setActivePrinciple] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<'workspace' | 'examples' | 'principles' | 'checks'>('workspace');

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);
  const [copiedQuestions, setCopiedQuestions] = useState<boolean>(false);
  const [showLicense, setShowLicense] = useState<boolean>(false);

  const [showPublishModal, setShowPublishModal] = useState<boolean>(false);
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copiedPublishedUrl, setCopiedPublishedUrl] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [publishedViewBrief, setPublishedViewBrief] = useState<ProjectBrief | null>(null);
  const [publishedViewLoading, setPublishedViewLoading] = useState<boolean>(false);
  const [publishedViewError, setPublishedViewError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const publishedId = params.get('brief');
    if (!publishedId) return;

    setPublishedViewLoading(true);
    fetch(`/api/brief/published/${encodeURIComponent(publishedId)}`)
      .then(async (res) => {
        const data = (await res.json()) as { brief?: ProjectBrief; error?: string };
        if (!res.ok || !data.brief) {
          throw new Error(data.error || 'Published brief not found.');
        }
        setPublishedViewBrief(data.brief);
      })
      .catch((err: unknown) => {
        setPublishedViewError(
          err instanceof Error ? err.message : 'Unable to load published brief.'
        );
      })
      .finally(() => {
        setPublishedViewLoading(false);
      });
  }, []);

  const runAnalysis = useCallback(async (textToAnalyze: string, nameToUse?: string) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setBrief(null);
      setErrorMessage(null);
      return;
    }

    if (trimmed.length < 15) {
      setErrorMessage('Enter at least a short sentence (15+ characters) to analyze.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/brief/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: trimmed,
          clientName: nameToUse?.trim() || undefined,
        }),
      });

      const data = (await response.json()) as { brief?: ProjectBrief; error?: string };

      if (!response.ok || !data.brief) {
        setErrorMessage(data.error || 'Could not analyze request.');
        return;
      }

      setBrief(data.brief);
    } catch {
      setErrorMessage('Unable to connect to the BriefReady analyzer.');
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runAnalysis(rawRequest, clientName);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [rawRequest, clientName, runAnalysis]);

  const wordCount = useMemo(() => {
    const trimmed = rawRequest.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [rawRequest]);

  const scrollToWorkspace = (focusInput = false) => {
    setActiveNav('workspace');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focusInput) {
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 350);
    }
  };

  const handleSelectSample = (text: string, name = '') => {
    setRawRequest(text);
    setClientName(name);
    setHighlightedPhrase(null);
    setSectionFilter('all');
    setViewFormat('brief');
    scrollToWorkspace(false);
  };

  const handleClearScope = () => {
    setRawRequest('');
    setClientName('');
    setBrief(null);
    setErrorMessage(null);
    setHighlightedPhrase(null);
    textareaRef.current?.focus();
  };

  const handleCopyBrief = async () => {
    if (!brief) return;
    const text = formatBriefAsPlainText(brief);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      setErrorMessage('Clipboard access was denied by your browser.');
    }
  };

  const handleCopyQuestions = async () => {
    if (!brief) return;
    const text = formatClientQuestionsEmail(brief);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      window.setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      setErrorMessage('Clipboard access was denied by your browser.');
    }
  };

  const handlePublishBrief = async () => {
    if (!brief) return;
    setIsPublishing(true);
    setPublishError(null);
    try {
      const response = await fetch('/api/brief/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) {
        setPublishError(data.error || 'Could not publish brief.');
        return;
      }
      setPublishedUrl(`${window.location.origin}/?brief=${data.id}`);
    } catch {
      setPublishError('Unable to reach server to publish brief.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyPublishedUrl = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopiedPublishedUrl(true);
      window.setTimeout(() => setCopiedPublishedUrl(false), 2000);
    } catch {
      setPublishError('Clipboard access was denied by your browser.');
    }
  };

  const handleDownloadBriefFile = () => {
    if (!brief) return;
    const text = formatBriefAsPlainText(brief);
    const slug = brief.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug || 'project-brief'}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const updateConfirmed = (confirmedDetails: ConfirmedDetail[]) => {
    setBrief((prev) => (prev ? { ...prev, confirmedDetails } : null));
  };

  const updateUnclear = (unclearWording: UnclearWording[]) => {
    setBrief((prev) => (prev ? { ...prev, unclearWording } : null));
  };

  const updateMissing = (missingDecisions: MissingDecision[]) => {
    setBrief((prev) => (prev ? { ...prev, missingDecisions } : null));
  };

  const updateDeliverables = (deliverables: DeliverableItem[]) => {
    setBrief((prev) => (prev ? { ...prev, deliverables } : null));
  };

  const updateQuestions = (clarificationQuestions: ClarificationQuestion[]) => {
    setBrief((prev) => (prev ? { ...prev, clarificationQuestions } : null));
  };

  const confirmedCount = brief?.confirmedDetails.length ?? 0;
  const unclearOpenCount =
    brief?.unclearWording.filter((u) => !u.resolved).length ?? 0;
  const missingOpenCount =
    brief?.missingDecisions.filter((m) => !m.resolved).length ?? 0;
  const questionCount = brief?.clarificationQuestions.length ?? 0;

  const mailtoHref = useMemo(() => {
    if (!brief) return '#';
    const subject = `Quick questions before we scope — ${brief.title}`;
    const body = formatClientQuestionsEmail(brief);
    return `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [brief, recipientEmail]);

  if (publishedViewLoading || publishedViewError || publishedViewBrief) {
    return (
      <div className="min-h-screen bg-[#0B0714] text-slate-100 px-4 sm:px-8 py-8">
        <div className="max-w-4xl mx-auto rounded-3xl bg-[#120E22] border border-[#3B2E68] p-6 sm:p-10 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#292147]">
            <div className="inline-flex items-center gap-2.5">
              <BriefLayersLogo className="w-7 h-7" framed />
              <span className="font-display text-base font-bold text-white">
                BriefReady
              </span>
              <span className="text-xs text-[#F5C451] font-mono">
                · Published Client Brief
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                window.history.replaceState({}, '', '/');
                setPublishedViewBrief(null);
                setPublishedViewError(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-[#170F2E] bg-[#F5C451] hover:bg-[#F8D06B] rounded-full transition-colors cursor-pointer"
            >
              Open in Workbench
            </button>
          </div>

          {publishedViewLoading ? (
            <p className="text-sm text-purple-200">Loading published brief...</p>
          ) : publishedViewError ? (
            <p className="text-sm text-[#F5C451]">{publishedViewError}</p>
          ) : publishedViewBrief ? (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {publishedViewBrief.title}
                </h1>
                <p className="mt-1 text-xs font-mono text-purple-200/80">
                  Original ask: “{publishedViewBrief.rawRequest}”
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-[#F5C451]">
                  01. Confirmed Requirements
                </h2>
                <ul className="space-y-1.5 text-sm text-slate-200">
                  {publishedViewBrief.confirmedDetails.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg bg-[#161229] border border-[#312854] px-3.5 py-2"
                    >
                      {item.statement}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-[#F5C451]">
                  02. Open Clarification Questions
                </h2>
                <ol className="space-y-2 text-sm text-slate-200">
                  {publishedViewBrief.clarificationQuestions
                    .filter((q) => q.included)
                    .map((q, idx) => (
                      <li
                        key={q.id}
                        className="rounded-lg bg-[#161229] border border-[#312854] px-3.5 py-2.5"
                      >
                        <span className="font-mono text-xs text-[#F5C451] mr-2">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-semibold text-white">
                          {q.topic}:
                        </span>{' '}
                        {q.question}
                      </li>
                    ))}
                </ol>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      id="top"
      className="min-h-screen bg-[#0B0714] bg-[radial-gradient(ellipse_90%_45%_at_50%_0%,rgba(109,40,217,0.24),transparent)] text-slate-100"
    >
      {/* Sticky Header: Rich royal purple center mixing smoothly outwards into pure white flanks */}
      <header className="sticky top-0 z-30 w-full bg-[linear-gradient(90deg,#FFFFFF_0%,#FFFFFF_10%,#E9D5FF_20%,#6D28D9_30%,#4C1D95_50%,#6D28D9_70%,#E9D5FF_80%,#FFFFFF_90%,#FFFFFF_100%)] sm:bg-[linear-gradient(90deg,#FFFFFF_0%,#FFFFFF_15%,#EDE9FE_23%,#7C3AED_30%,#4C1D95_36%,#4C1D95_64%,#7C3AED_70%,#EDE9FE_77%,#FFFFFF_85%,#FFFFFF_100%)] border-b-2 border-[#D4AF37] shadow-md">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Left white zone */}
          <div className="flex items-center shrink-0">
            <a
              href="#top"
              className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-[#2E1065] whitespace-nowrap shrink-0"
            >
              <BriefLayersLogo className="w-7 h-7 shrink-0" />
              <span>BriefReady</span>
            </a>
          </div>

          {/* Center Royal Purple Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center justify-center gap-1 sm:gap-2 px-2 overflow-x-auto max-w-full"
          >
            {(
              [
                { id: 'workspace', label: 'Workspace', href: '#workspace' },
                { id: 'examples', label: 'Examples', href: '#examples' },
                { id: 'principles', label: 'Principles', href: '#principles' },
                { id: 'checks', label: 'What it Checks', href: '#checks' },
              ] as const
            ).map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveNav(item.id)}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#2E0752] text-[#F8D57E] border border-[#F5C451]/75 shadow-xs'
                      : 'text-purple-50 hover:bg-white/15 hover:text-white border border-transparent'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right white zone */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => scrollToWorkspace(true)}
              className="px-4 py-2 text-xs font-semibold text-[#F8D57E] bg-gradient-to-r from-[#4C1D95] to-[#3B0764] hover:from-[#5B21B6] hover:to-[#4C1D95] border border-[#D4AF37] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Paste Request
            </button>
          </div>
        </div>
      </header>

      <div className="px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        {/* Top Cream / Alabaster Hero Card with Purple & Gold Luxury Touch */}
        <section className="max-w-[1360px] mx-auto rounded-3xl bg-gradient-to-br from-[#FFFFFF] via-[#FAF7F2] to-[#F3EBD8] text-slate-900 border border-[#D4AF37]/55 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* Hero Body: Compact Logo + Headline + Prominent CTA + Mini Before/After Example */}
          <div className="px-6 sm:px-10 py-8 sm:py-11 flex flex-col xl:flex-row items-center justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 lg:gap-7 flex-1 min-w-0">
              <div className="w-36 h-36 sm:w-44 sm:h-44 shrink-0 rounded-full bg-white border-2 border-[#D4AF37]/65 ring-4 ring-[#6D28D9]/10 flex items-center justify-center shadow-[inset_0_2px_14px_rgba(76,29,149,0.08)] overflow-hidden">
                <BriefLayersLogo className="w-24 h-24 sm:w-32 sm:h-32" />
              </div>

              <div className="max-w-xl text-center sm:text-left">
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#1E0B3B] leading-[1.08] text-balance">
                  Calm Clarity
                  <span className="inline-flex items-center justify-center sm:justify-start gap-2.5 mt-1 text-[#4C1D95]">
                    <BriefLayersLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" framed />
                    <span>for Messy Briefs.</span>
                  </span>
                </h1>

                <p className="mt-3.5 text-sm sm:text-base text-slate-700 leading-relaxed max-w-lg">
                  Paste any vague client email or chat message. BriefReady separates
                  confirmed facts from unclear wording and missing decisions—without
                  guessing or inventing scope.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToWorkspace(true)}
                    className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-[#F8D57E] bg-gradient-to-r from-[#4C1D95] via-[#5B21B6] to-[#3B0764] hover:from-[#5B21B6] hover:to-[#4C1D95] border border-[#D4AF37] rounded-full shadow-[0_10px_24px_rgba(76,29,149,0.28)] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Draft a Brief Now
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Small Example: Messy Brief -> Clear Brief */}
            <div className="w-full xl:w-[370px] shrink-0 rounded-2xl border border-[#D4AF37]/55 bg-white/90 p-4 shadow-sm">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#4C1D95] pb-2 border-b border-slate-200/80">
                <span>How it works in 10 seconds</span>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSample(
                      SAMPLE_REQUESTS[0].text,
                      SAMPLE_REQUESTS[0].clientName
                    )
                  }
                  className="text-[#3B0764] hover:text-[#6D28D9] underline underline-offset-2 cursor-pointer"
                >
                  Try live
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="rounded-lg bg-slate-100/90 border border-slate-200 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">
                    Messy client message
                  </p>
                  <p className="text-xs font-medium text-slate-900 mt-0.5">
                    “Build a modern website quickly”
                  </p>
                </div>

                <div className="rounded-lg bg-[#161029] border border-[#3B2E68] px-3 py-2.5 text-xs space-y-1.5">
                  <p className="text-[11px] font-medium text-[#F5C451]">
                    Clear BriefReady breakdown
                  </p>
                  <p className="text-emerald-300">
                    <span className="font-semibold">Confirmed:</span> Website deliverable
                  </p>
                  <p className="text-[#F8D57E]">
                    <span className="font-semibold">Unclear:</span> “modern”, “quickly”
                  </p>
                  <p className="text-purple-200">
                    <span className="font-semibold">Missing:</span> Pages, features, date & budget
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Hero Bottom Sample Strip */}
          <div className="px-6 sm:px-10 py-3.5 bg-[#F2ECE0] border-t border-[#D4AF37]/35 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-[#3B0764] mr-1">
              Try sample:
            </span>
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSelectSample(sample.text, sample.clientName)}
                className="px-3.5 py-1.5 text-xs font-medium text-[#F8D57E] bg-[#3B0764] hover:bg-[#5B21B6] border border-[#D4AF37]/50 rounded-full transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </section>

        {/* Main Deep Plum & Gold Workbench + Sections */}
        <main className="max-w-[1360px] mx-auto space-y-8">
          <section
            id="workspace"
            ref={workspaceRef}
            className="rounded-3xl bg-[#120E22] border border-[#3B2E68] shadow-[inset_0_1px_0_rgba(245,196,81,0.16),0_20px_50px_rgba(0,0,0,0.4)] p-5 sm:p-8 scroll-mt-20"
          >
            {/* Workbench Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#292147]">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                  Turn a request into an editable brief
                </h2>
                <p className="mt-2 text-sm text-purple-100/75 leading-relaxed">
                  Paste a client email, Slack note, or message. BriefReady keeps facts
                  strictly tied to what was written, flags ambiguous phrasing, and lists
                  every missing decision before you estimate or build.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample.text, sample.clientName)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap cursor-pointer ${
                      rawRequest.trim() === sample.text.trim()
                        ? 'bg-[#F5C451] text-[#170F2E] border-[#F5C451] font-semibold'
                        : 'bg-[#1D1736] text-purple-100 border-[#3A2F63] hover:bg-[#29204A]'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClearScope}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-full border border-[#3A2F63] bg-[#161229] text-purple-200/80 hover:text-white hover:border-[#F5C451]/50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Clear scope
                </button>
              </div>
            </div>

            {/* 2-Column Workspace Grid */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Raw Input + Quoted Verbatim */}
              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-2xl border border-[#312854] bg-[#161229] p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-white">
                      <span className="font-mono text-[#F5C451] mr-1.5">1.</span>
                      Paste Client Request
                    </h3>
                    <button
                      type="button"
                      onClick={handleClearScope}
                      className="text-xs text-purple-200/70 hover:text-[#F5C451] transition-colors cursor-pointer"
                    >
                      Clear input
                    </button>
                  </div>

                  <textarea
                    ref={textareaRef}
                    rows={5}
                    aria-label="Paste client request"
                    value={rawRequest}
                    onChange={(e) => setRawRequest(e.target.value)}
                    placeholder="Paste any client email, chat message, or project ask..."
                    className="w-full rounded-xl border border-[#342A5B] bg-[#0B0916] p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451] resize-y"
                  />

                  {errorMessage && (
                    <p role="alert" className="mt-2 text-xs text-[#F5C451]">
                      {errorMessage}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between text-xs text-purple-200/70 font-mono tabular-nums">
                    <span>
                      {wordCount} {wordCount === 1 ? 'word' : 'words'} pasted
                    </span>
                    {isAnalyzing && <span className="text-[#F5C451]">Updating brief...</span>}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#312854] bg-[#161229] p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-xs font-semibold text-white">
                      Original Request (Quoted Verbatim)
                    </h3>
                    <span className="text-[11px] text-purple-200/70 whitespace-nowrap">
                      No assumptions added
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#2C244D] bg-[#0B0916] p-3.5">
                    <RawRequestHighlighter
                      text={rawRequest}
                      confirmedItems={brief?.confirmedDetails ?? []}
                      unclearItems={brief?.unclearWording ?? []}
                      onSelectPhrase={(phrase) => {
                        setHighlightedPhrase(phrase);
                        setSectionFilter('confirmed-unclear');
                        setViewFormat('brief');
                      }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-purple-200/75">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/30 border border-emerald-400/60" />
                      Confirmed in text
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#F5C451]/30 border border-[#F5C451]/70" />
                      Unclear wording
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Editable Project Brief */}
              <div className="lg:col-span-8 rounded-2xl border border-[#312854] bg-[#141026] p-4 sm:p-6">
                {!brief ? (
                  <div className="py-12 text-center">
                    <p className="text-base font-semibold text-white">
                      Paste a client request on the left to build a structured brief
                    </p>
                    <p className="text-sm text-purple-200/70 mt-1.5 max-w-md mx-auto">
                      BriefReady extracts confirmed facts verbatim, highlights unclear phrasing, and lists missing decisions before you estimate.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSample(
                          SAMPLE_REQUESTS[0].text,
                          SAMPLE_REQUESTS[0].clientName
                        )
                      }
                      className="mt-5 px-4 py-2 text-xs font-semibold text-[#170F2E] bg-[#F5C451] hover:bg-[#F8D06B] rounded-full transition-colors cursor-pointer"
                    >
                      Load “Build a modern website quickly”
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Brief Title + Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#292147]">
                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          aria-label="Project brief title"
                          value={brief.title}
                          onChange={(e) =>
                            setBrief({ ...brief, title: e.target.value })
                          }
                          className="w-full font-display text-xl sm:text-2xl font-bold text-white bg-transparent border border-transparent hover:border-[#3A2F63] focus:border-[#F5C451] rounded px-2 py-0.5 -mx-2 focus:outline-none"
                        />
                        <p className="mt-1 text-xs text-purple-200/80 font-mono tabular-nums">
                          {confirmedCount} Confirmed · {unclearOpenCount} Unclear ·{' '}
                          {missingOpenCount} Missing · {questionCount} Client Questions
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyQuestions}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F8D57E] bg-[#241A42] border border-[#F5C451]/45 rounded-full hover:bg-[#312359] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          {copiedQuestions
                            ? 'Questions Copied'
                            : 'Share Client Questions'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#4C1D95] hover:bg-[#5B21B6] border border-[#6D28D9] rounded-full transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {copiedBrief ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Copied Brief
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy Brief
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPublishedUrl(null);
                            setPublishError(null);
                            setShowPublishModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#170F2E] bg-gradient-to-r from-[#F5C451] to-[#E5A93B] hover:from-[#F8D06B] hover:to-[#F0B849] rounded-full transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send / Publish
                        </button>
                      </div>
                    </div>

                    {/* Section Filter Tabs & Format Switch */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div
                        role="tablist"
                        aria-label="Brief sections"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {(
                          [
                            { id: 'all', label: 'All Sections' },
                            { id: 'confirmed-unclear', label: 'Confirmed & Unclear' },
                            { id: 'missing', label: 'Missing Decisions' },
                            { id: 'deliverables', label: 'Deliverables' },
                            { id: 'questions', label: 'Questions' },
                          ] as Array<{ id: BriefSectionFilter; label: string }>
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={sectionFilter === tab.id}
                            onClick={() => {
                              setSectionFilter(tab.id);
                              setViewFormat('brief');
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap cursor-pointer ${
                              sectionFilter === tab.id && viewFormat === 'brief'
                                ? 'bg-[#5B21B6] text-[#F8D57E] border-[#F5C451]/60'
                                : 'bg-[#1B1633] text-purple-200/80 border-[#2F2652] hover:text-white'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-full bg-[#1B1633] border border-[#2F2652]">
                        <button
                          type="button"
                          onClick={() => setViewFormat('brief')}
                          className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                            viewFormat === 'brief'
                              ? 'bg-[#F5C451] text-[#170F2E] font-semibold'
                              : 'text-purple-200/80 hover:text-white'
                          }`}
                        >
                          Brief
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewFormat('plain')}
                          className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                            viewFormat === 'plain'
                              ? 'bg-[#F5C451] text-[#170F2E] font-semibold'
                              : 'text-purple-200/80 hover:text-white'
                          }`}
                        >
                          Plain text
                        </button>
                      </div>
                    </div>

                    {/* Brief Content Area */}
                    {viewFormat === 'plain' ? (
                      <div className="mt-5 rounded-xl border border-[#312854] bg-[#0B0916] p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-medium text-purple-200/75">
                            Plain-text brief output
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyBrief}
                            className="text-xs font-medium text-[#F5C451] hover:text-[#F8D57E] cursor-pointer"
                          >
                            {copiedBrief ? 'Copied' : 'Copy plain text'}
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-200">
                          {formatBriefAsPlainText(brief)}
                        </pre>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-5">
                        {(sectionFilter === 'all' ||
                          sectionFilter === 'confirmed-unclear') && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                            <ConfirmedSection
                              items={brief.confirmedDetails}
                              onChange={updateConfirmed}
                            />
                            <UnclearSection
                              items={brief.unclearWording}
                              highlightedPhrase={highlightedPhrase}
                              onChange={updateUnclear}
                            />
                          </div>
                        )}

                        {(sectionFilter === 'all' || sectionFilter === 'missing') && (
                          <MissingSection
                            items={brief.missingDecisions}
                            onChange={updateMissing}
                          />
                        )}

                        {(sectionFilter === 'all' ||
                          sectionFilter === 'deliverables') && (
                          <DeliverablesSection
                            items={brief.deliverables}
                            onChange={updateDeliverables}
                          />
                        )}

                        {(sectionFilter === 'all' ||
                          sectionFilter === 'questions') && (
                          <QuestionsSection
                            items={brief.clarificationQuestions}
                            onChange={updateQuestions}
                            onCopyQuestions={handleCopyQuestions}
                            questionsCopied={copiedQuestions}
                          />
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Section 3: Common Ambiguities */}
          <section
            id="examples"
            className="rounded-3xl bg-[#120E22] border border-[#312854] p-6 sm:p-8 scroll-mt-20 shadow-xl"
          >
            <div className="max-w-2xl mb-6">
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Common Ambiguities
              </h2>
              <p className="mt-2 text-sm text-purple-100/75 leading-relaxed">
                Real requests often hide scope inside friendly shorthand. Click any
                phrase below to test it in BriefReady and see what still needs the
                client’s answer.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {COMMON_AMBIGUITIES.map((example) => (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => handleSelectSample(example.quote, '')}
                  className="text-left rounded-2xl border border-[#312854] bg-[#17122D] hover:border-[#F5C451]/70 hover:bg-[#1E173B] p-4 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-white leading-snug">
                      “{example.quote}”
                    </p>
                    <p className="mt-2 text-xs text-purple-200/70 leading-relaxed">
                      {example.note}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F5C451]">
                    Test phrase <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Section 4: How BriefReady protects your scope */}
          <section
            id="principles"
            className="rounded-3xl bg-[#120E22] border border-[#312854] p-6 sm:p-8 scroll-mt-20 shadow-xl"
          >
            <div className="max-w-2xl mb-6">
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                How BriefReady protects your scope
              </h2>
              <p className="mt-2 text-sm text-purple-100/75 leading-relaxed">
                Designed for freelancers and small teams who want calm alignment
                before kicking off design or code. Tap any card to inspect the rule.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PRINCIPLES.map((item) => {
                const isExpanded = activePrinciple === item.index;
                return (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() =>
                      setActivePrinciple(isExpanded ? null : item.index)
                    }
                    className={`text-left rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                      isExpanded
                        ? 'border-[#F5C451]/75 bg-[#1D163A]'
                        : 'border-[#312854] bg-[#17122D] hover:border-[#6D28D9]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-[#F5C451] mb-5">
                        <span>{item.index}</span>
                        <BriefLayersLogo className="w-6 h-6" framed />
                      </div>
                      <h3 className="text-lg font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs text-purple-100/80 leading-relaxed">
                        {item.summary}
                      </p>
                      {isExpanded && (
                        <p className="mt-3 pt-3 border-t border-[#312854] text-xs text-[#F8D57E] leading-relaxed">
                          {item.detail}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-medium text-white inline-flex items-center gap-1.5">
                      {isExpanded ? 'Hide rule' : 'Inspect rule'}{' '}
                      <ArrowRight className="w-3.5 h-3.5 text-[#F5C451]" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 5: What every complete brief checks */}
          <section
            id="checks"
            className="rounded-3xl bg-[#120E22] border border-[#312854] p-6 sm:p-8 scroll-mt-20 shadow-xl"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  What every complete brief checks
                </h2>
                <p className="mt-1.5 text-sm text-purple-100/75">
                  Six essential scope areas BriefReady audits in every pasted request.
                </p>
              </div>

              <button
                type="button"
                onClick={() => scrollToWorkspace(false)}
                className="text-xs font-semibold text-[#F5C451] hover:text-[#F8D57E] whitespace-nowrap cursor-pointer"
              >
                Back to workspace
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AUDIT_CHECKS.map((check) => (
                <div
                  key={check.num}
                  className="rounded-2xl border border-[#312854] bg-[#17122D] p-4"
                >
                  <h3 className="text-sm font-semibold text-white">
                    <span className="font-mono text-[#F5C451] mr-2">
                      {check.num}
                    </span>
                    {check.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-purple-200/75 leading-relaxed">
                    {check.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Footer & License */}
        <footer className="max-w-[1360px] mx-auto rounded-3xl bg-[#120E22] border border-[#312854] px-6 sm:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-purple-200/75">
              <span className="inline-flex items-center gap-2 font-semibold text-white">
                <BriefLayersLogo className="w-5 h-5 shrink-0" framed />
                BriefReady
              </span>
              <span aria-hidden="true" className="text-purple-400/50">
                ·
              </span>
              <span>© 2026 BriefReady</span>
              <span aria-hidden="true" className="text-purple-400/50">
                ·
              </span>
              <span>Apache License 2.0</span>
              <span aria-hidden="true" className="text-purple-400/50">
                ·
              </span>
              <button
                type="button"
                onClick={() => setShowLicense((prev) => !prev)}
                className="text-[#F5C451] hover:text-[#F8D57E] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {showLicense ? 'Hide License' : 'View License'}
              </button>
            </div>

            <div className="text-xs font-semibold tracking-wide text-[#F8D57E] whitespace-nowrap shrink-0">
              Built by <span className="text-white">Code Crusaders</span>
            </div>
          </div>

          {showLicense && (
            <div className="mt-5 pt-5 border-t border-[#292147] text-xs text-purple-200/80 leading-relaxed space-y-2">
              <p className="font-semibold text-[#F8D57E]">
                Apache License, Version 2.0 (SPDX-License-Identifier: Apache-2.0)
              </p>
              <p>
                Copyright 2026 BriefReady. Licensed under the Apache License, Version 2.0 (the “License”); you may not use this application or its source files except in compliance with the License. You may obtain a copy of the License at{' '}
                <span className="font-mono text-purple-100">
                  https://www.apache.org/licenses/LICENSE-2.0
                </span>
                .
              </p>
              <p className="text-purple-200/65">
                Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an “AS IS” BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
              </p>
            </div>
          )}
        </footer>
      </div>

      {/* Send / Publish Modal */}
      {showPublishModal && brief && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#161229] border border-[#D4AF37]/60 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#2D244F]">
              <div>
                <h2
                  id="publish-modal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Send or Publish Brief
                </h2>
                <p className="text-xs text-purple-200/75 mt-0.5">
                  Share a published client brief link, send clarification questions by email, or download the brief file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-purple-200/70 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Publish Shareable Link */}
            <div className="rounded-2xl border border-[#312854] bg-[#0F0C1D] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Globe className="w-4 h-4 text-[#F5C451]" />
                  <span>Publish Client-Ready Link</span>
                </div>
                <button
                  type="button"
                  onClick={handlePublishBrief}
                  disabled={isPublishing}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#170F2E] bg-[#F5C451] hover:bg-[#F8D06B] rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isPublishing ? 'Publishing...' : publishedUrl ? 'Republish' : 'Publish Link'}
                </button>
              </div>

              {publishError && (
                <p className="text-xs text-red-400">{publishError}</p>
              )}

              {publishedUrl && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    value={publishedUrl}
                    aria-label="Published brief URL"
                    className="flex-1 min-w-0 text-xs font-mono bg-[#0B0916] border border-[#342A5B] rounded-lg px-2.5 py-1.5 text-purple-100"
                  />
                  <button
                    type="button"
                    onClick={handleCopyPublishedUrl}
                    className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#4C1D95] hover:bg-[#5B21B6] rounded-lg cursor-pointer shrink-0"
                  >
                    {copiedPublishedUrl ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={publishedUrl}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#F5C451] border border-[#F5C451]/40 rounded-lg hover:bg-[#F5C451]/10 shrink-0"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {/* 2. Send Questions via Email */}
            <div className="rounded-2xl border border-[#312854] bg-[#0F0C1D] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Mail className="w-4 h-4 text-[#F5C451]" />
                <span>Send Clarification Questions by Email</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="client@company.com (optional)"
                  className="flex-1 text-xs bg-[#0B0916] border border-[#342A5B] rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                />
                <a
                  href={mailtoHref}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4C1D95] hover:bg-[#5B21B6] border border-[#6D28D9] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Open Email App
                </a>
              </div>
            </div>

            {/* 3. Download Brief File */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadBriefFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-purple-100 bg-[#1B1633] border border-[#342A5B] hover:border-[#F5C451]/50 rounded-full transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#F5C451]" />
                Download Brief (.txt)
              </button>

              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 text-xs font-medium text-purple-200/80 hover:text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
