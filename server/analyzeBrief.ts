import type {
  ClarificationQuestion,
  ConfirmedDetail,
  DeliverableItem,
  DetailCategory,
  MissingDecision,
  ProjectBrief,
  UnclearWording,
} from '../src/types/brief.ts';

interface AmbiguityRule {
  pattern: RegExp;
  reason: string;
  clarification: string;
}

const AMBIGUITY_RULES: AmbiguityRule[] = [
  {
    pattern: /\b(modern|sleek|clean|fresh|elevated|premium|world-class|eye-catching|cool|nice|pop)\b/gi,
    reason:
      'Describes a visual feeling, not a layout style, color direction, or reference benchmark.',
    clarification:
      'Can you share 2–3 websites or apps whose look and structure match what you expect?',
  },
  {
    pattern: /\b(quickly|soon|fast turnaround|in a few weeks?)\b/gi,
    reason:
      'Expresses urgency without a calendar target date, milestone schedule, or feedback turnaround.',
    clarification:
      'What exact target launch date do you have in mind, and are there any fixed event or campaign deadlines?',
  },
  {
    pattern: /\b(asap|as soon as possible|right away|immediately|urgent(?:ly)?)\b/gi,
    reason:
      'Signals urgency without a concrete launch date or review schedule.',
    clarification:
      'What exact target launch date or milestone deadline are you working toward?',
  },
  {
    pattern: /\b(user-friendly|intuitive|easy to use|seamless|smooth)\b/gi,
    reason:
      'Usability adjectives do not specify user flows, steps, or edge cases.',
    clarification:
      'Which specific user actions must be supported, and who is the primary user?',
  },
  {
    pattern: /\b(simple|basic|minimal|lightweight|standard|just)\b/gi,
    reason:
      '"Simple" or "standard" often hides assumptions about login, admin views, payments, or edge cases.',
    clarification:
      'Which exact screens and user actions are required for v1, and what can stay out of scope?',
  },
  {
    pattern: /\b(scalable|robust|enterprise-grade|high-performance|fast)\b/gi,
    reason:
      'Performance or scale expectations require measurable traffic or load-time targets.',
    clarification:
      'What expected user volume or performance benchmark should we design for?',
  },
  {
    pattern: /\b(etc\.?|and more|and similar|things like that|stuff like that|and so on)\b/gi,
    reason:
      'Open-ended phrasing leaves deliverables unbounded and causes scope drift.',
    clarification:
      'Could you list every item intended by that phrase so each one can be scoped?',
  },
  {
    pattern: /\b(later|some|several|a few|various|multiple|maybe|possibly|probably)\b/gi,
    reason:
      'Unfixed timing or quantities make effort estimation and handoff dates uncertain.',
    clarification:
      'Can you confirm the exact count, owner, and date when this will be ready?',
  },
  {
    pattern: /\b(flexible|affordable|reasonable|competitive|tbd|to be decided|open to)\b/gi,
    reason:
      'Unfixed commercial or schedule limits prevent locking a concrete proposal.',
    clarification:
      'Do you have a target budget range or timeline window in mind?',
  },
  {
    pattern: /\b(ai-powered|smart|intelligent|automated)\b/gi,
    reason:
      'Automation and AI vary from basic rules to custom API integrations.',
    clarification:
      'What concrete input, behavior, and output do you expect from this automated feature?',
  },
];

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}`;
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((line) => line.length > 2);
}

function detectProjectType(text: string): string {
  if (/\b(shop|store|e-?commerce|checkout|cart|shopify|woocommerce)\b/i.test(text)) {
    return 'E-Commerce Store Project Brief';
  }
  if (/\b(booking|appointment|reservation|calendar)\b/i.test(text)) {
    return 'Booking App Project Brief';
  }
  if (/\b(saas|portal|dashboard|web app|app redesign|mobile app|startup)\b/i.test(text)) {
    return 'Web App Project Brief';
  }
  if (/\b(website|homepage|landing page|site|redesign)\b/i.test(text)) {
    return 'Website Project Brief';
  }
  return 'Digital Project Brief';
}

function extractConfirmedDetails(sentences: string[], fullText: string): ConfirmedDetail[] {
  const details: ConfirmedDetail[] = [];
  const seen = new Set<string>();

  const addDetail = (category: DetailCategory, statement: string, sourceQuote: string) => {
    const key = statement.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    details.push({
      id: makeId('conf', details.length),
      category,
      statement: statement.trim(),
      sourceQuote: sourceQuote.trim(),
    });
  };

  // Deliverable noun extraction directly tied to written words
  const deliverableNouns: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /\b(website|site)\b/i, label: 'Project deliverable: Website' },
    { pattern: /\b(homepage)\b/i, label: 'Project deliverable: Homepage' },
    { pattern: /\b(landing page)\b/i, label: 'Project deliverable: Landing page' },
    { pattern: /\b(booking app)\b/i, label: 'Project deliverable: Booking app' },
    { pattern: /\b(client portal|portal)\b/i, label: 'Project deliverable: Client portal' },
    { pattern: /\b(web app|mobile app|app)\b/i, label: 'Project deliverable: Application' },
    { pattern: /\b(store|storefront|shop|e-?commerce)\b/i, label: 'Project deliverable: Online storefront' },
    { pattern: /\b(redesign)\b/i, label: 'Scope action: Redesign of existing product' },
    { pattern: /\b(dashboard)\b/i, label: 'Feature mentioned: Dashboard' },
  ];

  for (const item of deliverableNouns) {
    const match = fullText.match(item.pattern);
    if (match) {
      addDetail('Deliverable', item.label, match[0]);
      break;
    }
  }

  // Explicit integrations / platforms
  const techKeywords = [
    'Stripe',
    'Shopify',
    'WordPress',
    'Webflow',
    'HubSpot',
    'Salesforce',
    'Google Calendar',
    'SSO',
    'React',
    'iOS',
    'Android',
    'WCAG',
  ];
  for (const tech of techKeywords) {
    const match = fullText.match(new RegExp(`\\b${tech.replace('.', '\\.')}\\b`, 'i'));
    if (match) {
      addDetail('Platform', `Integration or platform specified: ${tech}`, match[0]);
    }
  }

  // Explicit budget figures
  const budgetMatch = fullText.match(
    /(?:\$|USD|EUR|GBP|€|£)\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmM])?(?:\s*(?:-|to|–)\s*(?:\$|USD|EUR|GBP|€|£)?\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmM])?)?/
  );
  if (budgetMatch) {
    addDetail('Budget', `Stated budget: ${budgetMatch[0].trim()}`, budgetMatch[0].trim());
  }

  // Explicit calendar dates or numeric timeframes
  const dateMatch = fullText.match(
    /\b(?:by\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{1,2})?(?:,?\s+\d{4})?|Q[1-4]\s*(?:\d{4})?|\d+\s*-\s*\d+\s+(?:weeks?|months?)|within\s+\d+\s+(?:days?|weeks?|months?))\b/i
  );
  if (dateMatch) {
    addDetail('Timeline', `Stated target timing: ${dateMatch[0].trim()}`, dateMatch[0].trim());
  }

  // Explicit existing assets
  const assetMatch = fullText.match(
    /\b(?:already have|we have)\s+([^.,;\n]+)/i
  );
  if (assetMatch) {
    addDetail('Asset', `Existing client asset: ${assetMatch[1].trim()}`, assetMatch[0].trim());
  }

  // Sentence-level explicit functional requirements
  for (const sentence of sentences) {
    if (sentence.length < 14) continue;
    if (
      /\b(need|needs|want|must|include|allow|enable|support|upload|book|pay|sync|log in|login|checkout)\b/i.test(
        sentence
      ) &&
      details.length < 6
    ) {
      addDetail('Feature', sentence, sentence);
    }
  }

  return details;
}

function extractUnclearWording(sentences: string[], fullText: string): UnclearWording[] {
  const unclear: UnclearWording[] = [];
  const seen = new Set<string>();

  for (const rule of AMBIGUITY_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(fullText)) !== null) {
      const phrase = match[0];
      const lower = phrase.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);

      const sentence =
        sentences.find((s) => s.toLowerCase().includes(lower)) ?? fullText.trim();

      unclear.push({
        id: makeId('unc', unclear.length),
        phrase,
        context: sentence,
        reason: `"${phrase}" ${rule.reason.charAt(0).toLowerCase()}${rule.reason.slice(1)}`,
        suggestedClarification: rule.clarification,
        resolutionNote: '',
        resolved: false,
      });

      if (unclear.length >= 10) return unclear;
    }
  }

  return unclear;
}

function extractMissingDecisions(fullText: string): MissingDecision[] {
  const checks: Array<{
    topic: string;
    headline: string;
    priority: 'High' | 'Medium';
    presentPattern: RegExp;
    prompt: string;
    impact: string;
  }> = [
    {
      topic: 'Pages & Structure',
      headline: 'Exact page count or screen list is not specified',
      priority: 'High',
      presentPattern: /\b(\d+\s*pages?|\d+\s*screens?|sitemap|pages?:\s*[a-z]+)\b/i,
      prompt: 'Which exact pages or screens do you need included in v1?',
      impact:
        'A 1-page site and a 7-page site require completely different effort and timelines.',
    },
    {
      topic: 'Core Functionality',
      headline: 'Required user actions and features are not defined',
      priority: 'High',
      presentPattern:
        /\b(no backend|static only|contact form only|login and dashboard|user roles defined)\b/i,
      prompt: 'What specific actions must visitors or users complete (forms, login, booking, payments, CRM)?',
      impact:
        'Without knowing what visitors must do (forms, login, accounts, payments), core functionality cannot be scoped.',
    },
    {
      topic: 'Content & Assets',
      headline: 'Owner and delivery date for copy, images, and branding are missing',
      priority: 'Medium',
      presentPattern:
        /\b(brand guidelines attached|copy is ready|we will provide final copy by)\b/i,
      prompt: 'Who is supplying the final written copy, photos, and brand assets, and when will they be ready?',
      impact:
        'Projects stall most often when no one has agreed who writes the text or supplies visual assets.',
    },
    {
      topic: 'Timeline & Deadlines',
      headline: 'No concrete target launch date or milestone schedule',
      priority: 'High',
      presentPattern:
        /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?\s+\d{1,2}|\d{4}-\d{2}-\d{2})\b/i,
      prompt: 'What exact target launch date and review turnaround schedule are we aiming for?',
      impact:
        'Relative timing leaves review turnaround and launch expectations misaligned.',
    },
    {
      topic: 'Definition of Done',
      headline: 'Definition of done, revision rounds, and hosting/handoff are unstated',
      priority: 'Medium',
      presentPattern:
        /\b(revision rounds|definition of done|hosted on vercel|hosted on aws|handoff checklist)\b/i,
      prompt: 'What defines "done" for launch—including how many revision rounds are expected and where this will be hosted?',
      impact:
        'Agreed review limits, device QA scope, and hosting ownership prevent endless final edits.',
    },
    {
      topic: 'Budget & Constraints',
      headline: 'No target budget range or commercial constraint stated',
      priority: 'High',
      presentPattern: /(\$|USD|EUR|GBP|€|£)\s?\d[\d,]*/i,
      prompt: 'Do you have a target budget range in mind so we can match the scope accordingly?',
      impact:
        'Knowing the budget ceiling prevents proposing solutions outside approved spend.',
    },
  ];

  const missing: MissingDecision[] = [];
  for (const check of checks) {
    if (!check.presentPattern.test(fullText)) {
      missing.push({
        id: makeId('miss', missing.length),
        topic: check.topic,
        headline: check.headline,
        priority: check.priority,
        prompt: check.prompt,
        impact: check.impact,
        decisionNote: '',
        resolved: false,
      });
    }
  }

  return missing;
}

function buildDeliverables(
  fullText: string,
  missingDecisions: MissingDecision[]
): DeliverableItem[] {
  const isBlocked = missingDecisions.length > 0;
  const baseStatus: 'Confirmed' | 'Pending client answer' = isBlocked
    ? 'Pending client answer'
    : 'Confirmed';

  const subject = /\b(app|portal)\b/i.test(fullText)
    ? 'Application'
    : /\b(store|shop|storefront)\b/i.test(fullText)
      ? 'Storefront'
      : 'Website';

  const items: DeliverableItem[] = [
    {
      id: 'deliv-1',
      title: `${subject} brief (exact scope pending confirmation)`,
      category: 'Scope',
      description: 'Written agreement of in-scope screens, flows, and excluded items.',
      status: baseStatus,
      completed: false,
    },
    {
      id: 'deliv-2',
      title: 'Finalize sitemap and exact page/screen count',
      category: 'Structure',
      description: 'Confirmed list of pages or views required for launch.',
      status: missingDecisions.some((m) => m.topic === 'Pages & Structure')
        ? 'Pending client answer'
        : 'Confirmed',
      completed: false,
    },
    {
      id: 'deliv-3',
      title: 'Define core user actions, login, and payment scope',
      category: 'Functionality',
      description: 'Clear specification for interactive workflows and third-party services.',
      status: missingDecisions.some((m) => m.topic === 'Core Functionality')
        ? 'Pending client answer'
        : 'Confirmed',
      completed: false,
    },
    {
      id: 'deliv-4',
      title: 'Confirm copywriting & visual asset ownership before layout begins',
      category: 'Assets',
      description: 'Assigned responsibility and delivery dates for text, logos, and imagery.',
      status: missingDecisions.some((m) => m.topic === 'Content & Assets')
        ? 'Pending client answer'
        : 'Confirmed',
      completed: false,
    },
    {
      id: 'deliv-5',
      title: 'Agree on review round limit, QA devices, and launch handoff checklist',
      category: 'Launch',
      description: 'Defined acceptance criteria, hosting target, and revision boundaries.',
      status: missingDecisions.some((m) => m.topic === 'Definition of Done')
        ? 'Pending client answer'
        : 'Confirmed',
      completed: false,
    },
  ];

  return items;
}

function buildClarificationQuestions(
  unclearWording: UnclearWording[],
  missingDecisions: MissingDecision[]
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];

  for (const missing of missingDecisions) {
    questions.push({
      id: makeId('q', questions.length),
      topic: missing.topic,
      question: missing.prompt,
      linkedSource: `Missing: ${missing.topic}`,
      included: true,
      answered: false,
      answerNote: '',
    });
  }

  for (const unclear of unclearWording) {
    const isVisual = /visual|feeling|look/i.test(unclear.reason);
    const topicLabel = isVisual
      ? 'Visual direction'
      : /urgency|target date|schedule/i.test(unclear.reason)
        ? 'Timeline'
        : `Clarify "${unclear.phrase}"`;

    questions.push({
      id: makeId('q', questions.length),
      topic: topicLabel,
      question: `When you say "${unclear.phrase}", ${unclear.suggestedClarification.charAt(0).toLowerCase()}${unclear.suggestedClarification.slice(1)}`,
      linkedSource: `Unclear wording: "${unclear.phrase}"`,
      included: true,
      answered: false,
      answerNote: '',
    });
  }

  return questions.slice(0, 10);
}

export function analyzeClientRequest(rawRequest: string, clientName?: string): ProjectBrief {
  const cleaned = rawRequest.trim();
  const sentences = splitSentences(cleaned);
  const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;
  const projectType = detectProjectType(cleaned);
  const title = clientName?.trim()
    ? `${clientName.trim()} — ${projectType}`
    : projectType;

  const confirmedDetails = extractConfirmedDetails(sentences, cleaned);
  const unclearWording = extractUnclearWording(sentences, cleaned);
  const missingDecisions = extractMissingDecisions(cleaned);
  const deliverables = buildDeliverables(cleaned, missingDecisions);
  const clarificationQuestions = buildClarificationQuestions(
    unclearWording,
    missingDecisions
  );

  return {
    id: `brief-${Date.now()}`,
    title,
    projectType,
    clientContext: clientName?.trim() || 'Client Request',
    rawRequest: cleaned,
    analyzedAt: new Date().toISOString(),
    confirmedDetails,
    unclearWording,
    missingDecisions,
    deliverables,
    clarificationQuestions,
    stats: {
      wordCount,
      sentenceCount: sentences.length,
      confirmedCount: confirmedDetails.length,
      unclearCount: unclearWording.length,
      missingCount: missingDecisions.length,
      deliverableCount: deliverables.length,
      questionCount: clarificationQuestions.length,
    },
  };
}
