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

export interface GuardrailCheck {
  name: string;
  status: CheckLevel;
  detail: string;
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
  comments: string[];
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