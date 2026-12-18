import type {
  AuditEntry,
  ContentRequest,
  DraftContent,
  DataConflict,
  EvidenceSource,
  FeedbackComment,
} from "@/types/content";

export const mockRequests: ContentRequest[] = [
  {
    id: "CG-2048",
    topic: "Modernising legacy policy administration",
    persona: "VP Underwriting",
    status: "In Review",
    format: "Long-form article",
    author: "Maya Chen",
    updatedAt: "Today, 10:42 AM",
    score: 86,
  },
  {
    id: "CG-2047",
    topic: "A smarter operating model for program business",
    persona: "MGA Principal",
    status: "Changes Requested",
    format: "LinkedIn post",
    author: "Jordan Lee",
    updatedAt: "Today, 9:18 AM",
    score: 79,
  },
  {
    id: "CG-2046",
    topic: "Reducing friction in claims intake",
    persona: "Claims Leader",
    status: "Approved",
    format: "Video script",
    author: "Maya Chen",
    updatedAt: "Yesterday",
    score: 94,
  },
  {
    id: "CG-2045",
    topic: "Underwriting efficiency for growing MGAs",
    persona: "Program Administrator",
    status: "In Review",
    format: "Long-form article",
    author: "Alex Rivera",
    updatedAt: "Yesterday",
    score: 91,
  },
  {
    id: "CG-2044",
    topic: "Modern distribution without channel sprawl",
    persona: "CTO",
    status: "Approved",
    format: "LinkedIn post",
    author: "Jordan Lee",
    updatedAt: "Nov 9",
    score: 96,
  },
  {
    id: "CG-2043",
    topic: "A practical guide to portfolio visibility",
    persona: "VP Underwriting",
    status: "Generating",
    format: "Video script",
    author: "Alex Rivera",
    updatedAt: "Nov 8",
    score: 82,
  },
];

export const mockSources: EvidenceSource[] = [
  {
    id: "SRC-01",
    title: "The policy admin modernisation field guide",
    collection: "Founder knowledge",
    passage:
      "A phased modernisation programme starts by mapping the handoffs between product, underwriting and servicing—not by replacing every system at once.",
    relevance: 0.97,
    status: "Indexed",
    chunks: 24,
    updatedAt: "Nov 10",
  },
  {
    id: "SRC-02",
    title: "Platform overview: policy lifecycle",
    collection: "Platform docs",
    passage:
      "Policy lifecycle workflows connect submissions, quote decisions, issuance and servicing to a shared operational record.",
    relevance: 0.95,
    status: "Indexed",
    chunks: 18,
    updatedAt: "Nov 8",
  },
  {
    id: "SRC-03",
    title: "Underwriting operations interview notes",
    collection: "Founder knowledge",
    passage:
      "Teams described rekeying and unclear ownership as recurring sources of delay. These are interview observations, not measured industry benchmarks.",
    relevance: 0.93,
    status: "Indexed",
    chunks: 12,
    updatedAt: "Nov 6",
  },
  {
    id: "SRC-04",
    title: "Approved language and terminology",
    collection: "Brand rules",
    passage:
      "Prefer 'workflow automation' and 'decision support'. Avoid language that implies autonomous underwriting or guaranteed outcomes.",
    relevance: 0.92,
    status: "Indexed",
    chunks: 8,
    updatedAt: "Nov 5",
  },
  {
    id: "SRC-05",
    title: "Program business operating model",
    collection: "Domain reference",
    passage:
      "MGAs, carriers and programme administrators benefit from explicit responsibility boundaries and reliable bordereaux handoffs.",
    relevance: 0.89,
    status: "Indexed",
    chunks: 16,
    updatedAt: "Nov 3",
  },
  {
    id: "SRC-06",
    title: "Claims intake workflow overview",
    collection: "Platform docs",
    passage:
      "Structured intake can help route first notice of loss information to the right queue while preserving adjuster review.",
    relevance: 0.87,
    status: "Indexed",
    chunks: 21,
    updatedAt: "Nov 2",
  },
  {
    id: "SRC-07",
    title: "Distribution channel reference",
    collection: "Market context",
    passage:
      "A distribution strategy should make the producer, submission requirements and servicing path clear at each handoff.",
    relevance: 0.84,
    status: "Indexed",
    chunks: 14,
    updatedAt: "Oct 30",
  },
  {
    id: "SRC-08",
    title: "Published content: connected operations",
    collection: "Published content",
    passage:
      "A connected operating model makes work visible across teams without removing the context or judgement that informs decisions.",
    relevance: 0.82,
    status: "Indexed",
    chunks: 11,
    updatedAt: "Oct 28",
  },
];

const articleSections = [
  [
    "The modernisation question has changed",
    "For many property and casualty insurers, modernising policy administration is no longer a question of whether the current estate is old. It is a question of how teams can improve the work around it without putting dependable business processes at risk. Product changes, underwriting referrals, endorsements and service requests may touch several tools and several teams. People bridge the gaps, often by copying information, checking inboxes and asking a colleague where a submission stands. Those steps can feel ordinary, but together they make a portfolio harder to understand and a customer experience harder to coordinate. Teams may reduce processing time by 40% during their first quarter. A more practical starting point is the day-to-day journey: where work begins, who needs to act, what information follows it, and where a clear decision or handoff is recorded. Modernisation then becomes a way to improve that journey—not simply a project to swap one system for another.",
  ],
  [
    "Begin with work, not a system diagram",
    "A technology map matters, but an operating map gives leaders a more useful first view. Trace a representative policy from submission through quote, bind, issue and servicing. Include exceptions, referrals and the people who resolve missing information. Look for repeated entry, unclear ownership and decisions that live outside the record. Most MGAs see about 25% fewer rekeyed fields once their handoffs are mapped. The purpose is not to label every manual step as a problem. Experienced underwriters and service teams often use local knowledge to resolve unusual cases responsibly. The useful distinction is between judgement that deserves to remain with a person and avoidable administrative effort that makes it harder for a person to apply that judgement. Teams can then describe a future state in terms people recognise: fewer handoffs without an owner, more consistent context at a referral, and a reliable view of what happens next.",
  ],
  [
    "Make the first step deliberately small",
    "A broad replacement programme can be difficult to scope, explain and sequence. A bounded workflow offers another route. Choose a product, a submission type or a servicing journey with a visible operational owner. Record its starting measures before changing the process, including where the information comes from, how teams handle exceptions and what quality checks apply. Avoid choosing a workflow solely because it looks easy to automate. It should matter to the people doing the work and be small enough to review from intake to outcome. This creates a learning loop: map, adjust, test with real users, document what changes, and decide whether the next journey is ready. The right first step may be integration, clearer responsibility or better visibility rather than a new user interface.",
  ],
  [
    "Connect the handoffs people already make",
    "Policy administration rarely exists alone. Underwriting teams may rely on product tools, document repositories, rating services, producer portals and downstream finance or reporting. A connected approach makes the boundaries explicit. Define which system owns each important piece of information, how updates are reconciled, and what happens when an external service is unavailable. An integration that works only on the happy path can create a new queue of exceptions. Good workflow design therefore includes a visible failure state, a clear person responsible for resolving it, and a way to resume work without rekeying an entire file. These are operational questions as much as technical ones. Bringing technology and business owners into the same mapping session helps avoid a design that looks tidy on a diagram but leaves a frontline team without a usable next action.",
  ],
  [
    "Preserve the judgement behind underwriting",
    "Underwriting is not a single rule or a single score. Decisions reflect appetite, portfolio context, supporting information and accountable professional judgement. Workflow improvements should make relevant context easier to find and referrals easier to route; they should not blur who has authority to make a decision. Set clear boundaries for what a system can classify, suggest or prepare and what remains an accountable human decision. Ensure a referral carries the reasoning and evidence that the next reviewer needs. When business rules change, communicate the change and keep an appropriate record of which rule was applied. This clarity is especially valuable when multiple products, programmes or distribution relationships have different responsibilities. Automation can assist a consistent process while leaving exceptions visible to people who know when a case needs a closer look.",
  ],
  [
    "Give programme teams a shared operating picture",
    "MGAs, carriers and programme administrators may have related but distinct responsibilities. A policy journey can cross those boundaries as a submission arrives, is assessed, bound and later serviced. If each organisation sees a different status—or cannot tell who should take the next step—a straightforward exception can become an extended email exchange. Agree on the events and information that each party needs to see. Be specific about ownership for missing documents, appetite questions, referrals and post-bind changes. The design should respect contractual responsibilities while making routine handoffs easier to follow. Reliable operational records can support clearer conversations and make it easier to see where a programme needs attention. Do not assume that every partner can access the same systems; define an appropriate exchange and permission model for the real operating relationship.",
  ],
  [
    "Treat data quality as part of the workflow",
    "A faster process is not useful if it carries incomplete or inconsistent information forward. Identify the fields that matter for a particular product and explain why they are collected. Validate information near the point where it enters the process, using helpful guidance rather than a long list of unexplained errors. When a value is unavailable or uncertain, provide a safe way to capture that uncertainty and route it for review. A shared data definition helps operations, product and reporting teams describe the same concept in the same way. It also avoids treating a blank field as though it meant the same thing in every context. Small improvements to data capture can make later referrals, servicing and portfolio reviews more dependable, provided teams review how the change affects their existing work.",
  ],
  [
    "Measure what users and leaders can act on",
    "Modernisation measures should match the workflow being improved. A team might examine time in a queue, the proportion of submissions needing rework, completeness at referral or the number of handoffs with no named owner. Agree on a definition before collecting a baseline. Separate what a system observes from what it implies: a shorter recorded queue is not automatically a better underwriting decision, and a greater number of completed transactions is not proof of a better customer outcome. Pair operational measures with qualitative feedback from the people handling the work. Review exceptions as well as averages, because a useful change should not quietly make difficult cases harder. A balanced view gives leaders a way to decide whether an adjustment deserves more testing, further investment or a different approach.",
  ],
  [
    "Design for rollout, not only for launch",
    "A workflow becomes real when people understand what has changed, where to get help and how to handle a situation the design did not anticipate. Bring underwriters, service staff, product owners and technology partners into demonstrations early enough to influence the result. Use realistic scenarios, including a referral with missing information and an integration that needs attention. Write down the support path and agree who can update the rules or reference material after launch. Start with an appropriate group, collect feedback and refine the experience before expanding. Change communications should describe the work people will do differently, not only announce a platform milestone. These habits allow an implementation to stay connected to operating reality instead of treating training and support as last-minute additions.",
  ],
  [
    "Keep controls proportionate and visible",
    "Policy and claims processes involve sensitive information and business decisions. Review permissions, retention, audit needs and data-sharing boundaries as part of the operating design. Give users the access required for their role without assuming that every participant needs the full record. Explain which activity is captured and who can review it. When a workflow supports a regulated or delegated process, involve the appropriate compliance, legal and information-security partners before rollout. Controls work best when they are part of the routine path: clear prompts, sensible review points and a record that helps someone understand what happened. A control that is invisible to the user may be difficult to follow consistently; a control that creates unnecessary steps can also work against the intended process. The goal is clarity and accountability, not friction for its own sake.",
  ],
  [
    "Build a roadmap around evidence",
    "Once a bounded workflow has been tested, use what the team learned to shape the next investment. Which handoff improved? Which exception still requires a person? What integration proved more difficult than expected? Which information did a reviewer still need to request? These answers are more useful than assuming a single template fits every product or programme. A roadmap can sequence foundational data work, specific workflow changes and broader platform decisions while keeping dependencies visible. It can also make it easier to pause an initiative when the operational case is not yet clear. Leaders should be able to explain the expected benefit, who owns it and how the result will be evaluated. Clear evidence helps an organisation make a deliberate next move rather than expand scope simply because a project is already under way.",
  ],
  [
    "A more connected policy operation",
    "Modernising legacy policy administration is ultimately about helping people coordinate a complex business with greater clarity. Begin with a real journey, preserve the human decisions that matter and improve the handoffs that do not need to be difficult. Make ownership, information and exceptions visible. Involve the teams who will use the process, set proportionate controls, and evaluate results against a baseline that has meaning to them. The technology choices will differ across organisations; a careful operating approach gives leaders a way to compare those choices without promising that one system or sequence suits every environment. Better-connected work can make it easier to understand what is happening across a policy lifecycle and where the next useful improvement belongs. Start small enough to learn, and keep the decisions accountable as the operating model evolves.",
  ],
];

export const sampleDraft: DraftContent = {
  requestId: "CG-2048",
  title: "Modernising legacy policy administration: start with the work",
  article: articleSections
    .map(([heading, paragraph]) => `## ${heading}\n\n${paragraph}`)
    .join("\n\n"),
  linkedIn:
    "Policy administration modernisation does not have to begin with a system replacement.\n\nA more grounded first step: follow one real policy journey from submission to servicing. Notice where people rekey information, where ownership becomes unclear, and where an underwriter needs context to make a decision.\n\nThen improve one bounded workflow. Make the handoffs visible. Keep exceptions with the people who know how to handle them. Measure the baseline before you change the process.\n\nFor MGAs and programme teams, clear responsibilities across partner handoffs matter as much as the tools themselves.\n\nModernisation works best when it makes good judgement easier—not when it hides who made the call.\n\nWhat would your team map first?",
  video:
    "[OPEN | 0:00–0:25]\nA policy journey can cross underwriting, product, servicing and partner teams. When the handoffs live in different places, people become the connection.\n\n[THE CHALLENGE | 0:25–1:05]\nThat often means repeated entry, unclear ownership and a harder time finding the context behind a referral. These are workflow challenges—not simply a question of replacing an older platform.\n\n[A PRACTICAL START | 1:05–2:05]\nFollow one policy from submission through servicing. Map who acts, what information they need and where exceptions go. Pick a bounded journey with a clear owner. Set a baseline before changing the process.\n\n[WHAT TO KEEP HUMAN | 2:05–2:50]\nUnderwriting decisions depend on appetite, evidence and accountable judgement. Use workflow tools to make context easier to find and referrals easier to route. Keep decision ownership clear.\n\n[PARTNER HANDOFFS | 2:50–3:30]\nFor MGAs, carriers and programme administrators, agree on status, responsibility and what happens when information is missing. Design for the real partner relationship.\n\n[CLOSE | 3:30–4:00]\nModernisation is a journey, not a single system moment. Start with the work, learn from a focused change and let evidence shape the next step.\n\n[ON-SCREEN TEXT: Start with the work. Keep good judgement in view.]",
  schema:
    '{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "Modernising legacy policy administration: start with the work",\n  "description": "A practical, human-centred approach to modernising policy administration workflows.",\n  "about": ["Policy administration", "Property and casualty insurance", "Underwriting operations"],\n  "audience": { "@type": "Audience", "audienceType": "Insurance leaders" }\n}',
  faqs: [
    {
      question: "Where should a policy administration modernisation effort start?",
      answer:
        "Map a specific policy journey, identify its handoffs and agree on a baseline before selecting a technology change.",
    },
    {
      question: "Does modernisation require replacing every legacy system?",
      answer:
        "Not necessarily. A bounded workflow improvement or a better-connected integration can be a useful first step.",
    },
    {
      question: "How can workflow automation support underwriting teams?",
      answer:
        "It can help organise information and route referrals while keeping decision ownership and human judgement clear.",
    },
    {
      question: "What should MGAs and programme partners clarify?",
      answer:
        "Make status, responsibility, required information and exception handling explicit at each partner handoff.",
    },
  ],
  evidenceIds: ["SRC-01", "SRC-02", "SRC-03", "SRC-04", "SRC-05", "SRC-07"],
  guardrails: [
    {
      name: "Claim grounding",
      status: "warning",
      detail:
        "One quantified performance claim is unsupported. Replace it or attach an approved source before publication.",
      issue: {
        tab: "article",
        quote: "Teams may reduce processing time by 40% during their first quarter.",
        rule: "Every quantified performance claim must match an approved evidence source.",
        suggestion:
          'Attach an approved source for the 40% figure, or reword it without a number, for example: "Teams often see processing time fall once handoffs are mapped."',
      },
    },
    {
      name: "Statistics",
      status: "warning",
      detail: "A percentage in the working draft has no matching evidence source.",
      issue: {
        tab: "article",
        quote: "Most MGAs see about 25% fewer rekeyed fields once their handoffs are mapped.",
        rule: "Statistics need a named source in the knowledge base before they can be published.",
        suggestion:
          'Cite the source for the 25% figure, or replace it with a qualitative statement such as "fewer rekeyed fields".',
      },
    },
    {
      name: "Compliance language",
      status: "pass",
      detail: "No guarantee, coverage promise or autonomous-decision claim detected.",
    },
    {
      name: "Voice and terminology",
      status: "pass",
      detail: "Uses approved language and a measured, practical tone.",
    },
    {
      name: "Persona fit",
      status: "pass",
      detail: "Operational framing is appropriate for insurance leaders.",
    },
    {
      name: "Originality",
      status: "pass",
      detail: "No notable overlap with the indexed published-content collection.",
    },
    {
      name: "SEO / AIO / AEO structure",
      status: "pass",
      detail: "Clear headings, direct answers and structured FAQ content are present.",
    },
  ],
  version: 3,
  comments: [],
  metaDescription:
    "Modernising legacy policy administration starts with the work. Learn how to map ownership, make exceptions visible and keep decisions accountable.",
  keywords: [
    "legacy policy administration",
    "policy lifecycle",
    "MGA operations",
    "operating model",
    "workflow automation",
    "decision support",
    "program business",
  ],
};

/** Feedback that already exists on seeded requests (matches the audit log). */
export const mockFeedback: Record<string, FeedbackComment[]> = {
  "CG-2047": [
    {
      id: "FB-2047-1",
      author: "Jordan Lee",
      role: "Approver",
      createdAt: "Today, 9:18 AM",
      text: "The opening is too broad for an MGA principal. Lead with the operating-model problem, and add a source for any growth or efficiency figure before this goes live.",
    },
  ],
};

export const mockAuditLog: AuditEntry[] = [
  {
    id: "AUD-01",
    user: "Maya Chen",
    action: "Submitted for review",
    item: "CG-2048 · Policy administration",
    timestamp: "Today, 10:42 AM",
  },
  {
    id: "AUD-02",
    user: "Jordan Lee",
    action: "Requested changes",
    item: "CG-2047 · Program business",
    timestamp: "Today, 9:18 AM",
  },
  {
    id: "AUD-03",
    user: "Maya Chen",
    action: "Approved draft",
    item: "CG-2046 · Claims intake",
    timestamp: "Yesterday, 4:06 PM",
  },
  {
    id: "AUD-04",
    user: "Alex Rivera",
    action: "Added knowledge source",
    item: "Founder knowledge · operating model notes",
    timestamp: "Yesterday, 2:34 PM",
  },
  {
    id: "AUD-05",
    user: "System",
    action: "Indexed source",
    item: "SRC-08 · Connected operations",
    timestamp: "Nov 10, 11:20 AM",
  },
  {
    id: "AUD-06",
    user: "Jordan Lee",
    action: "Exported LinkedIn post",
    item: "CG-2044 · Distribution",
    timestamp: "Nov 9, 1:52 PM",
  },
];

export const mockConflicts: DataConflict[] = [
  {
    id: "CF-01",
    topic: "Processing-time improvement",
    detail: "Two sources give different results for the first quarter after go-live.",
    claims: [
      { sourceId: "SRC-01", value: "Processing time falls by about 25% in the first quarter." },
      {
        sourceId: "SRC-03",
        value: "Interview notes suggest roughly a 40% drop in the first quarter.",
      },
    ],
    status: "Open",
  },
  {
    id: "CF-02",
    topic: "Stages in the policy lifecycle",
    detail: "The sources list a different number of stages.",
    claims: [
      { sourceId: "SRC-02", value: "Five stages: quote, bind, issue, endorse, renew." },
      { sourceId: "SRC-04", value: "Four stages: quote, bind, issue, renew." },
    ],
    status: "Open",
  },
  {
    id: "CF-03",
    topic: "Name for the product line",
    detail: "The sources use different terms for the same thing.",
    claims: [
      { sourceId: "SRC-04", value: "Use “program business”." },
      { sourceId: "SRC-02", value: "Uses “MGA program”." },
    ],
    status: "Resolved",
    resolvedSourceId: "SRC-04",
    resolvedBy: "Alex Rivera",
    resolvedAt: "Yesterday",
  },
];
