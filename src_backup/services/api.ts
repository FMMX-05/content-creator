import { mockAuditLog, mockRequests, mockSources, sampleDraft } from "@/data/mockData";
import type { AuditEntry, ContentRequest, DraftContent, NewRequestInput, SourceUploadInput, EvidenceSource } from "@/types/content";

// This placeholder keeps the future gateway configuration in one place. Mock mode never calls it.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const wait = () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));
let requestStore: ContentRequest[] = [...mockRequests];
let sourceStore: EvidenceSource[] = [...mockSources];
let draftStore: DraftContent = { ...sampleDraft, comments: [] };
let auditStore: AuditEntry[] = [...mockAuditLog];

function record(action: string, item: string) {
  auditStore = [{ id: `AUD-${Date.now()}`, user: "Maya Chen", action, item, timestamp: "Just now" }, ...auditStore];
}

export async function listRequests(): Promise<ContentRequest[]> {
  await wait();
  return [...requestStore];
}

export async function createRequest(input: NewRequestInput): Promise<ContentRequest> {
  await wait();
  const request: ContentRequest = { id: `CG-${2050 + requestStore.length}`, topic: input.topic, persona: input.persona, status: "In Review", format: input.formats[0] ?? "Long-form article", author: "Maya Chen", updatedAt: "Just now", score: 86 };
  requestStore = [request, ...requestStore];
  record("Created content request", request.id);
  return request;
}

export async function getRequest(id: string): Promise<ContentRequest | undefined> {
  await wait();
  return requestStore.find((request) => request.id === id);
}

export async function getDraft(id: string): Promise<DraftContent | undefined> {
  await wait();
  return { ...draftStore, requestId: id };
}

export async function sendFeedback(id: string, comment: string): Promise<DraftContent> {
  await wait();
  draftStore = { ...draftStore, comments: [...draftStore.comments, comment], version: draftStore.version + 1 };
  requestStore = requestStore.map((request) => request.id === id ? { ...request, status: "Changes Requested", updatedAt: "Just now" } : request);
  record("Requested changes", id);
  return { ...draftStore, requestId: id };
}

export async function approveDraft(id: string): Promise<ContentRequest | undefined> {
  await wait();
  requestStore = requestStore.map((request) => request.id === id ? { ...request, status: "Approved", updatedAt: "Just now", score: 94 } : request);
  record("Approved draft", id);
  return requestStore.find((request) => request.id === id);
}

export async function exportDraft(id: string, format: string): Promise<string> {
  await wait();
  record(`Exported ${format}`, id);
  if (format === "JSON-LD") return draftStore.schema;
  if (format === "Markdown") return `# ${draftStore.title}\n\n${draftStore.article}`;
  if (format === "HTML") return `<article><h1>${draftStore.title}</h1><pre>${draftStore.article}</pre></article>`;
  if (format === "DOCX") return `${draftStore.title}\n\n${draftStore.article}`;
  return draftStore.article;
}

export async function uploadSource(input: SourceUploadInput): Promise<EvidenceSource> {
  await wait();
  const source: EvidenceSource = { id: `SRC-${String(sourceStore.length + 1).padStart(2, "0")}`, title: input.name, collection: "Founder knowledge", passage: "Recently added sample source. Review its contents before relying on it as evidence.", relevance: 0, status: "Queued", chunks: 0, updatedAt: "Just now" };
  sourceStore = [source, ...sourceStore];
  record("Uploaded knowledge source", input.name);
  return source;
}

export async function listSources(): Promise<EvidenceSource[]> {
  await wait();
  return [...sourceStore];
}

export async function getAuditLog(): Promise<AuditEntry[]> {
  await wait();
  return [...auditStore];
}