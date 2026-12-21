import { getSupabase } from "@/lib/supabase";
import type { ContentFormat } from "@/types/content";

// Where the n8n workflow listens. Use the Test URL while testing, the Production URL once the workflow is published.
const WEBHOOK_URL =
  import.meta.env["VITE_N8N_WEBHOOK_URL"] ?? "http://localhost:5678/webhook/competitor-analysis";

export type StudyKind = "cogitate" | "market" | "competitor";

export interface Competitor { id: string; name: string; website: string; focus: string }
export interface ContentIdea { title: string; format: string; reason: string }
export interface Study {
  id: string; kind: StudyKind; subject: string; summary: string;
  themes: string[]; strengths: string[]; gaps: string[];
  subjects: { name: string; summary: string }[];
  contentIdeas: ContentIdea[]; pages: string[];
  readable: boolean; createdAt: string; when: string;
}
export interface Suggestion { id: string; title: string; format: ContentFormat; persona: string; reason: string; when: string }
export interface ApprovedSuggestion extends Suggestion { status: string; approvedBy: string; approvedWhen: string }

interface CompetitorRow { id: string; name: string; website: string; focus: string }
interface AnalysisRow { id: string; kind: StudyKind; subject: string; summary: string; details: Record<string, unknown> | null; created_at: string }
interface SuggestionRow { id: string; title: string; format: ContentFormat; persona: string; reason: string; created_at: string; status?: string; approved_by?: string | null; approved_at?: string | null }

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

/** Turns a stored timestamp into the short label the screens show ("Today, 10:42 AM", "Yesterday", "Dec 9"). */
export function whenLabel(iso: string): string {
  const date = new Date(iso);
  if (Date.now() - date.getTime() < 60_000) return "Just now";
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (date >= startOfToday) return `Today, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  if (date >= startOfYesterday) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The next automatic run: the workflow is scheduled for every Monday at 9:00 AM. */
export function nextMondayRun(from: Date = new Date()): Date {
  const run = new Date(from);
  run.setHours(9, 0, 0, 0);
  let add = (1 - run.getDay() + 7) % 7;
  if (add === 0 && from.getTime() >= run.getTime()) add = 7;
  run.setDate(run.getDate() + add);
  return run;
}

export async function listCompetitors(): Promise<Competitor[]> {
  const { data, error } = await getSupabase().from("competitors").select("id, name, website, focus").order("created_at", { ascending: true }).returns<CompetitorRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function addCompetitor(input: { name: string; website: string; focus: string }): Promise<void> {
  const { error } = await getSupabase().from("competitors").insert({ name: input.name, website: input.website, focus: input.focus });
  if (error) throw error;
}

export async function removeCompetitor(id: string): Promise<void> {
  const { error } = await getSupabase().from("competitors").delete().eq("id", id);
  if (error) throw error;
}

/** The newest study of each kind: Cogitate, Users & Markets and Competitors. */
export async function listLatestStudies(): Promise<Study[]> {
  const { data, error } = await getSupabase().from("analyses").select("id, kind, subject, summary, details, created_at").order("created_at", { ascending: false }).limit(30).returns<AnalysisRow[]>();
  if (error) throw error;
  const newest = new Map<StudyKind, AnalysisRow>();
  for (const row of data ?? []) if (!newest.has(row.kind)) newest.set(row.kind, row);
  return (["cogitate", "market", "competitor"] as const).flatMap((kind) => {
    const row = newest.get(kind);
    if (!row) return [];
    const details = row.details ?? {};
    const subjects = Array.isArray(details["subjects"])
      ? (details["subjects"] as { name?: unknown; summary?: unknown }[]).map((item) => ({ name: String(item.name ?? ""), summary: String(item.summary ?? "") })).filter((item) => item.name)
      : [];
    const contentIdeas = Array.isArray(details["content_ideas"])
      ? (details["content_ideas"] as { title?: unknown; format?: unknown; reason?: unknown }[]).map((item) => ({ title: String(item.title ?? ""), format: String(item.format ?? ""), reason: String(item.reason ?? "") })).filter((item) => item.title)
      : [];
    return [{ id: row.id, kind: row.kind, subject: row.subject, summary: row.summary, themes: strings(details["themes"]), strengths: strings(details["strengths"]), gaps: strings(details["gaps"]), subjects, contentIdeas, pages: strings(details["pages"]), readable: details["readable"] !== false, createdAt: row.created_at, when: whenLabel(row.created_at) }];
  });
}

/** Suggestions the automation made that nobody has approved or dismissed yet. */
export async function listSuggestions(): Promise<Suggestion[]> {
  const { data, error } = await getSupabase().from("suggestions").select("id, title, format, persona, reason, created_at").eq("status", "New").order("created_at", { ascending: false }).limit(20).returns<SuggestionRow[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: row.id, title: row.title, format: row.format, persona: row.persona, reason: row.reason, when: whenLabel(row.created_at) }));
}

/** Suggestions a person approved. They wait here until publishing to WordPress and HubSpot is connected. */
export async function listApprovedSuggestions(): Promise<ApprovedSuggestion[]> {
  const { data, error } = await getSupabase().from("suggestions").select("id, title, format, persona, reason, created_at, status, approved_by, approved_at").in("status", ["Approved", "Published"]).order("approved_at", { ascending: false }).limit(20).returns<SuggestionRow[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: row.id, title: row.title, format: row.format, persona: row.persona, reason: row.reason, when: whenLabel(row.created_at), status: row.status ?? "Approved", approvedBy: row.approved_by ?? "", approvedWhen: row.approved_at ? whenLabel(row.approved_at) : "" }));
}

/** Marks the chosen suggestions as approved, with who approved them and when. */
export async function approveSuggestions(ids: string[], approvedBy: string): Promise<void> {
  if (ids.length === 0) return;
  const db = getSupabase();
  const { error } = await db.from("suggestions").update({ status: "Approved", approved_by: approvedBy, approved_at: new Date().toISOString() }).in("id", ids).eq("status", "New");
  if (error) throw error;
  // The audit line is a nice-to-have: a logging problem must not undo the approval.
  await db.from("audit_log").insert({ user_name: approvedBy, action: "Approved content suggestions", item: `${ids.length} suggestion${ids.length === 1 ? "" : "s"}` });
}

export async function dismissSuggestion(id: string): Promise<void> {
  const { error } = await getSupabase().from("suggestions").update({ status: "Dismissed" }).eq("id", id);
  if (error) throw error;
}

/** Tells the n8n workflow to run now. n8n answers straight away and keeps working in the background. */
export async function startAnalysis(requestedBy: string): Promise<number> {
  const startedAt = Date.now();
  const response = await fetch(WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestedBy }) });
  if (!response.ok) throw new Error(`n8n answered with status ${response.status}`);
  return startedAt;
}
