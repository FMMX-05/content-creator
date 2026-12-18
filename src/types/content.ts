export type RequestStatus = "Generating" | "In Review" | "Changes Requested" | "Approved";
export type UserRole = "Editor" | "Approver" | "Knowledge Admin" | "Administrator";
export type ContentFormat = "Long-form article" | "LinkedIn post" | "Video script";
export type SourceStatus = "Queued" | "Processing" | "Indexed" | "Failed";
export type CheckLevel = "pass" | "warning" | "fail";

export interface ContentRequest {
  id: string;
  topic: string;
  persona: string;
  status: RequestStatus;
  format: ContentFormat;
  author: string;
  updatedAt: string;
  score: number;
}

export interface EvidenceSource {
  id: string;
  title: string;
  collection: string;
  passage: string;
  relevance: number;
  status: SourceStatus;
  chunks: number;
  updatedAt: string;
}

export type DraftTab = "article" | "linkedin" | "video";

/** The exact sentence a guardrail check flagged, the rule it broke and how to fix it. */
export interface GuardrailIssue {
  quote: string;
  rule: string;
  suggestion: string;
  tab: DraftTab;
}

export interface GuardrailCheck {
  name: string;
  status: CheckLevel;
  detail: string;
  issue?: GuardrailIssue;
}

/** One piece of reviewer feedback: who wrote it, in what role, when, and what they asked for. */
export interface FeedbackComment {
  id: string;
  author: string;
  role: UserRole;
  createdAt: string;
  text: string;
  /** The exact text this comment is about, when it was made on a selection. */
  quote?: string;
  /** Set when the editor marks this review request as done. */
  completedAt?: string;
}

export interface DraftContent {
  requestId: string;
  title: string;
  article: string;
  linkedIn: string;
  video: string;
  schema: string;
  faqs: { question: string; answer: string }[];
  evidenceIds: string[];
  guardrails: GuardrailCheck[];
  version: number;
  comments: FeedbackComment[];
  metaDescription: string;
  keywords: string[];
}

export interface NewRequestInput {
  topic: string;
  persona: string;
  intent: string;
  claims: string[];
  voice: string;
  formats: ContentFormat[];
}

export interface SourceUploadInput {
  name: string;
  size: number;
}

export interface AuditEntry {
  id: string;
  user: string;
  action: string;
  item: string;
  timestamp: string;
}

/** Two or more sources that disagree about the same fact. */
export interface ConflictClaim {
  sourceId: string;
  value: string;
}

export interface DataConflict {
  id: string;
  topic: string;
  detail: string;
  claims: ConflictClaim[];
  status: "Open" | "Resolved";
  resolvedSourceId?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}
