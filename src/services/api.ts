import { getSupabase } from "@/lib/supabase";
import { whenLabel } from "@/services/automation";
import {
  mockAuditLog,
  mockConflicts,
  mockFeedback,
  mockRequests,
  mockSources,
  sampleDraft,
} from "@/data/mockData";
import type {
  AuditEntry,
  ContentRequest,
  DraftContent,
  NewRequestInput,
  SourceUploadInput,
  DataConflict,
  EvidenceSource,
  FeedbackComment,
  UserRole,
} from "@/types/content";

// This placeholder keeps the future gateway configuration in one place. Mock mode never calls it.
export const API_BASE_URL = import.meta.env["VITE_API_BASE_URL"] ?? "";
const wait = () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));
let requestStore: ContentRequest[] = [...mockRequests];
let sourceStore: EvidenceSource[] = [...mockSources];
let conflictStore: DataConflict[] = mockConflicts.map((item) => ({
  ...item,
  claims: item.claims.map((claim) => ({ ...claim })),
}));
// One draft per request, so comments and version numbers never leak between requests.
const draftStore: Record<string, DraftContent> = {};
let auditStore: AuditEntry[] = [...mockAuditLog];

function record(action: string, item: string, user = "Maya Chen") {
  auditStore = [
    { id: `AUD-${Date.now()}`, user, action, item, timestamp: "Just now" },
    ...auditStore,
  ];
}

const nowLabel = () =>
  `Today, ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;

/** Meta description and keywords for a new request, based on its topic and persona. */
function buildMeta(id: string): { metaDescription: string; keywords: string[] } {
  const request = requestStore.find((item) => item.id === id);
  if (!request)
    return { metaDescription: sampleDraft.metaDescription, keywords: sampleDraft.keywords };
  const topic = request.topic.trim();
  const persona = request.persona.trim();
  const lead = `${topic}: a practical guide for ${persona} teams on mapping the work, making ownership visible and keeping decisions accountable.`;
  const metaDescription =
    lead.length <= 160 ? lead : `${lead.slice(0, 157).replace(/\s+\S*$/, "")}...`;
  const keywords = [
    ...new Set([topic.toLowerCase(), persona.toLowerCase(), ...sampleDraft.keywords.slice(1)]),
  ];
  return { metaDescription, keywords };
}

/** Returns the stored draft for a request, creating it from the sample the first time. */
function draftFor(id: string): DraftContent {
  const existing = draftStore[id];
  if (existing) return existing;
  const seeded = mockRequests.some((request) => request.id === id);
  const created: DraftContent = {
    ...sampleDraft,
    requestId: id,
    // Seeded requests keep the sample's version; a brand-new request starts at v1.
    version: seeded ? sampleDraft.version : 1,
    comments: [...(mockFeedback[id] ?? [])],
    ...(seeded ? {} : buildMeta(id)),
  };
  draftStore[id] = created;
  return created;
}

export async function listRequests(): Promise<ContentRequest[]> {
  await wait();
  return [...requestStore];
}

/** Creates a request owned by the person who is signed in (the author you pass in). */
export async function createRequest(
  input: NewRequestInput,
  author: string,
): Promise<ContentRequest> {
  await wait();
  const request: ContentRequest = {
    id: `CG-${2050 + requestStore.length}`,
    topic: input.topic,
    persona: input.persona,
    status: "In Review",
    format: input.formats[0] ?? "Long-form article",
    author,
    updatedAt: "Just now",
    score: 86,
  };
  requestStore = [request, ...requestStore];
  record("Created content request", request.id, author);
  return request;
}

export async function getRequest(id: string): Promise<ContentRequest | undefined> {
  await wait();
  return requestStore.find((request) => request.id === id);
}

export async function getDraft(id: string): Promise<DraftContent | undefined> {
  await wait();
  return { ...draftFor(id) };
}

/**
 * Saves feedback. Feedback is a comment about the draft, not a change to it,
 * so the version number is NOT touched here.
 */
export async function sendFeedback(
  id: string,
  comment: string,
  author: { name: string; role: UserRole },
  quote?: string,
): Promise<DraftContent> {
  await wait();
  const current = draftFor(id);
  const entry: FeedbackComment = {
    id: `FB-${Date.now()}`,
    author: author.name,
    role: author.role,
    createdAt: nowLabel(),
    text: comment,
    ...(quote ? { quote } : {}),
  };
  draftStore[id] = { ...current, comments: [...current.comments, entry] };
  requestStore = requestStore.map((request) =>
    request.id === id
      ? { ...request, status: "Changes Requested", updatedAt: "Just now" }
      : request,
  );
  record("Requested changes", id, author.name);
  return { ...draftFor(id) };
}

export interface DraftEdits {
  article: string;
  linkedIn: string;
  video: string;
}

/** Saves edited text. The version goes up by one only if the text really changed. */
export async function saveDraftEdits(
  id: string,
  edits: DraftEdits,
  authorName: string,
): Promise<DraftContent> {
  await wait();
  const current = draftFor(id);
  const changed =
    current.article !== edits.article ||
    current.linkedIn !== edits.linkedIn ||
    current.video !== edits.video;
  if (!changed) return { ...current };
  const next: DraftContent = { ...current, ...edits, version: current.version + 1 };
  draftStore[id] = next;
  requestStore = requestStore.map((request) =>
    request.id === id ? { ...request, updatedAt: "Just now" } : request,
  );
  record(`Saved draft edits (v${next.version})`, id, authorName);
  return { ...next };
}

export async function approveDraft(id: string): Promise<ContentRequest | undefined> {
  await wait();
  requestStore = requestStore.map((request) =>
    request.id === id
      ? { ...request, status: "Approved", updatedAt: "Just now", score: 94 }
      : request,
  );
  record("Approved draft", id);
  return requestStore.find((request) => request.id === id);
}

export async function exportDraft(id: string, format: string): Promise<string> {
  await wait();
  record(`Exported ${format}`, id);
  const draft = draftFor(id);
  if (format === "JSON-LD") return draft.schema;
  if (format === "Markdown") return `# ${draft.title}\n\n${draft.article}`;
  if (format === "HTML")
    return `<article><h1>${draft.title}</h1><pre>${draft.article}</pre></article>`;
  if (format === "DOCX") return `${draft.title}\n\n${draft.article}`;
  return draft.article;
}

export async function uploadSource(input: SourceUploadInput): Promise<EvidenceSource> {
  await wait();
  const source: EvidenceSource = {
    id: `SRC-${String(sourceStore.length + 1).padStart(2, "0")}`,
    title: input.name,
    collection: "Founder knowledge",
    passage: "Recently added source. Review its contents before relying on it as evidence.",
    relevance: 0,
    status: "Queued",
    chunks: 0,
    updatedAt: "Just now",
  };
  sourceStore = [source, ...sourceStore];
  record("Uploaded knowledge source", input.name);
  return source;
}

export async function listSources(): Promise<EvidenceSource[]> {
  const { data, error } = await getSupabase()
    .from("kb_sources")
    .select("id, title, collection, passage, status, chunks, updated_at")
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    collection: row.collection,
    passage: row.passage || "",
    relevance: 100,
    status: row.status,
    chunks: row.chunks ?? 0,
    updatedAt: row.updated_at ? whenLabel(row.updated_at) : "Just now",
  }));
}

export async function getAuditLog(): Promise<AuditEntry[]> {
  await wait();
  return [...auditStore];
}

export async function listConflicts(): Promise<DataConflict[]> {
  await wait();
  return conflictStore.map((item) => ({ ...item }));
}

/** Marks a conflict resolved by choosing which source is right. Returns the updated list. */
export async function resolveConflict(
  id: string,
  sourceId: string,
  user: string,
): Promise<DataConflict[]> {
  await wait();
  conflictStore = conflictStore.map((item) =>
    item.id === id
      ? {
          ...item,
          status: "Resolved",
          resolvedSourceId: sourceId,
          resolvedBy: user,
          resolvedAt: "Just now",
        }
      : item,
  );
  record(`Resolved data conflict (using ${sourceId})`, id, user);
  return conflictStore.map((item) => ({ ...item }));
}

export async function reopenConflict(id: string, user: string): Promise<DataConflict[]> {
  await wait();
  conflictStore = conflictStore.map((item) =>
    item.id === id
      ? { id: item.id, topic: item.topic, detail: item.detail, claims: item.claims, status: "Open" }
      : item,
  );
  record("Reopened data conflict", id, user);
  return conflictStore.map((item) => ({ ...item }));
}

/** Marks every open review request as completed. The request goes back to In Review. */
export async function completeFeedback(id: string, user: string): Promise<DraftContent> {
  await wait();
  const current = draftFor(id);
  const completedAt = nowLabel();
  draftStore[id] = {
    ...current,
    comments: current.comments.map((item) => (item.completedAt ? item : { ...item, completedAt })),
  };
  requestStore = requestStore.map((request) =>
    request.id === id && request.status === "Changes Requested"
      ? { ...request, status: "In Review", updatedAt: "Just now" }
      : request,
  );
  record("Completed review requests", id, user);
  return { ...draftFor(id) };
}
