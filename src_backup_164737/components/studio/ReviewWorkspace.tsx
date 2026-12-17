import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Copy, FileText, MessageSquareText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { approveDraft, exportDraft, getDraft, getRequest, listSources, sendFeedback } from "@/services/api";
import type { ContentRequest, DraftContent, EvidenceSource, UserRole } from "@/types/content";
import { canApprove, canEditDraft } from "@/lib/permissions";
import { StatusBadge } from "@/components/studio/StudioUi";

const articleClaim = "Teams may reduce processing time by 40% during their first quarter.";

export function ReviewWorkspace({ requestId, role, onUpdate, onBack }: { requestId: string; role: UserRole; onUpdate: (request: ContentRequest | undefined) => void; onBack: () => void }) {
  const [draft, setDraft] = useState<DraftContent | null>(null);
  const [request, setRequest] = useState<ContentRequest | null>(null);
  const [sources, setSources] = useState<EvidenceSource[]>([]);
  const [tab, setTab] = useState("article");
  const [commentOpen, setCommentOpen] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [editable, setEditable] = useState(false);
  const [expandedEvidence, setExpandedEvidence] = useState<string | null>(null);
  const [selectedCheck, setSelectedCheck] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([getDraft(requestId), getRequest(requestId), listSources()]).then(([loadedDraft, loadedRequest, loadedSources]) => {
      if (!active) return;
      setDraft(loadedDraft ?? null);
      setRequest(loadedRequest ?? null);
      setSources(loadedSources);
    });
    return () => { active = false; };
  }, [requestId]);

  const evidence = useMemo(() => sources.filter((source) => draft?.evidenceIds.includes(source.id)), [sources, draft?.evidenceIds]);
  if (!draft || !request) return <div className="space-y-5"><div className="h-7 w-1/3 animate-pulse rounded bg-muted" /><div className="h-56 animate-pulse rounded-lg bg-muted" /><p className="text-sm text-muted-foreground">Loading sample draft…</p></div>;

  const content = tab === "article" ? draft.article : tab === "linkedin" ? draft.linkedIn : tab === "video" ? draft.video : "";
  const changeContent = (value: string) => setDraft({ ...draft, article: tab === "article" ? value : draft.article, linkedIn: tab === "linkedin" ? value : draft.linkedIn, video: tab === "video" ? value : draft.video });
  const resolveExport = async (format: string) => {
    try {
      const text = await exportDraft(requestId, format);
      if (format === "Copy") {
        await navigator.clipboard.writeText(tab === "schema" ? draft.schema : content);
        toast.success("Draft copied to clipboard.");
        return;
      }
      const filename = `${requestId.toLowerCase()}-${format.toLowerCase().replaceAll(" ", "-")}.${format === "JSON-LD" ? "json" : format === "HTML" ? "html" : format === "Markdown" ? "md" : "txt"}`;
      const mime = format === "JSON-LD" ? "application/ld+json" : format === "HTML" ? "text/html" : "text/plain";
      const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(`${format} sample downloaded.`);
      if (format === "DOCX") toast.info("This local sample is plain text; Word formatting is not included.");
    } catch {
      toast.error("Export wasn't available. Please try again.");
    }
  };
  const copyText = async (value: string, label: string) => {
    try { await navigator.clipboard.writeText(value); toast.success(`${label} copied.`); }
    catch { toast.error("Clipboard access isn't available in this preview."); }
  };
  const submitFeedback = async () => {
    if (!comment.trim()) return toast.error("Add a comment before requesting changes.");
    setBusy(true);
    try {
      const updated = await sendFeedback(requestId, comment.trim());
      setDraft(updated);
      const nextRequest = await getRequest(requestId);
      setRequest(nextRequest ?? null);
      onUpdate(nextRequest);
      setComment("");
      setCommentOpen(false);
      toast.success("Feedback saved. The author can revise this sample draft.");
    } catch { toast.error("Feedback couldn't be saved. Please try again."); }
    finally { setBusy(false); }
  };
  const approve = async () => {
    setBusy(true);
    try {
      const updated = await approveDraft(requestId);
      setRequest(updated ?? null);
      onUpdate(updated);
      setApprovalOpen(false);
      toast.success("Sample draft approved.");
    } catch { toast.error("Approval couldn't be saved. Please try again."); }
    finally { setBusy(false); }
  };
  const openIssue = (name: string) => {
    setSelectedCheck(selectedCheck === name ? null : name);
    document.getElementById("unsupported-claim")?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTab("article");
  };

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 xl:flex-row xl:items-center xl:justify-between">
        <div><Button variant="ghost" size="sm" onClick={onBack} className="-ml-3 mb-3 text-muted-foreground">← Back to dashboard</Button><div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="request-id">{request.id}</Badge><StatusBadge status={request.status} /></div><h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-8 text-foreground">{draft.title}</h1><p className="mt-1 text-sm text-muted-foreground">Sample draft · Version {draft.version} · {request.persona}</p></div>
        <div className="flex items-center gap-2 self-start xl:self-center"><Button variant="outline" size="sm" onClick={() => resolveExport("Copy")}><Copy />Copy</Button><Button variant="outline" size="sm" onClick={() => resolveExport("Markdown")}><ArrowDownToLine />Export</Button></div>
      </div>
      <div className="mb-5 flex items-start gap-3 rounded-md border border-info-border bg-info-soft px-4 py-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /><p className="text-sm font-medium text-foreground">Nothing goes live without human approval.</p><span className="ml-auto text-xs text-muted-foreground">Sample data</span></div>

      <div className="grid items-start gap-5 2xl:grid-cols-[260px_minmax(400px,1fr)_285px] xl:grid-cols-[220px_minmax(360px,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="review-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Brief summary</h2><FileText className="size-4 text-muted-foreground" /></div><div className="space-y-3 text-sm"><ReviewMeta label="Persona" value={request.persona} /><ReviewMeta label="Format" value={request.format} /><ReviewMeta label="Owner" value={request.author} /><ReviewMeta label="Last updated" value={request.updatedAt} /></div></section>
          <section className="review-panel"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Evidence</h2><Badge variant="secondary">{evidence.length} sources</Badge></div><div className="space-y-2">{evidence.map((source) => <button key={source.id} onClick={() => setExpandedEvidence(expandedEvidence === source.id ? null : source.id)} className="evidence-row w-full text-left"><span className="flex items-start justify-between gap-2"><span className="text-xs font-medium leading-5 text-foreground">{source.title}</span><ChevronDown className={`mt-1 size-3 shrink-0 text-muted-foreground transition-transform ${expandedEvidence === source.id ? "rotate-180" : ""}`} /></span><span className="mt-1 flex justify-between text-[11px] text-muted-foreground"><span>{source.collection}</span><span>{Math.round(source.relevance * 100)}% match</span></span>{expandedEvidence === source.id && <span className="mt-3 block border-t border-border pt-3 text-xs leading-5 text-muted-foreground">“{source.passage}”</span>}</button>)}</div></section>
        </aside>

        <section className="min-w-0">
          <Tabs value={tab} onValueChange={setTab}>
            <div className="flex flex-wrap items-center justify-between gap-3"><TabsList className="h-auto flex-wrap justify-start"><TabsTrigger value="article">Article</TabsTrigger><TabsTrigger value="linkedin">LinkedIn</TabsTrigger><TabsTrigger value="video">Video script</TabsTrigger><TabsTrigger value="schema">Schema & FAQ</TabsTrigger></TabsList><div className="flex items-center gap-2"><label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" className="size-3.5 accent-primary" checked={editable} onChange={(event) => setEditable(event.target.checked)} />Edit draft</label><Badge variant="outline">v{draft.version}</Badge></div></div>
            {(["article", "linkedin", "video"] as const).map((key) => <TabsContent key={key} value={key} className="mt-4"><div className="editor-panel"><div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{key === "article" ? "Long-form article" : key === "linkedin" ? "LinkedIn post" : "Video script"}</p><p className="mt-1 text-xs text-muted-foreground">Sample draft · {content.trim().split(/\s+/).filter(Boolean).length} words</p></div><Button variant="ghost" size="icon" aria-label="Copy text" onClick={() => resolveExport("Copy")}><Copy /></Button></div>{editable ? <Textarea className="min-h-[650px] resize-y border-0 p-0 text-sm leading-7 shadow-none focus-visible:ring-0" value={content} onChange={(event) => changeContent(event.target.value)} /> : <DraftBody content={content} mode={key} onClaimClick={() => setExpandedEvidence("unsupported")} />}</div>{expandedEvidence === "unsupported" && <div className="claim-detail mt-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-warning-foreground">Needs source</span><button aria-label="Close detail" onClick={() => setExpandedEvidence(null)}><ChevronDown className="size-4" /></button></div><p className="mt-2 text-xs leading-5 text-foreground">This 40% sample claim is intentionally unsupported. Attach an approved source or remove it before publishing.</p></div>}</TabsContent>)}
            <TabsContent value="schema" className="mt-4 space-y-4"><div className="editor-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Article structured data</h2><Button size="sm" variant="outline" onClick={() => copyText(draft.schema, "JSON-LD")}><Copy />Copy JSON-LD</Button></div><pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-6 text-foreground"><code>{draft.schema}</code></pre></div><div className="editor-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Frequently asked questions</h2><Badge variant="secondary">{draft.faqs.length} answers</Badge></div><div className="divide-y divide-border">{draft.faqs.map((faq) => <div key={faq.question} className="py-4 first:pt-0 last:pb-0"><div className="flex items-start justify-between gap-4"><h3 className="text-sm font-medium leading-6 text-foreground">{faq.question}</h3><Button size="icon" variant="ghost" className="size-8 shrink-0" aria-label={`Copy answer for ${faq.question}`} onClick={() => copyText(`${faq.question}\n\n${faq.answer}`, "FAQ answer")}><Copy /></Button></div><p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</p></div>)}</div></div></TabsContent>
          </Tabs>
        </section>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="review-panel"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">Guardrail report</h2><Badge variant="outline" className="score-pill"><ShieldCheck className="size-3" />86 / 100</Badge></div><div className="mt-4 flex items-center gap-3 rounded-md bg-warning-soft px-3 py-3"><AlertTriangle className="size-4 shrink-0 text-warning-foreground" /><p className="text-xs leading-5 text-foreground">2 warnings · 1 unsupported claim</p></div><Accordion type="multiple" className="mt-2">{draft.guardrails.map((item) => <AccordionItem key={item.name} value={item.name} className="border-b-border"><AccordionTrigger className="gap-2 py-3 text-left hover:no-underline"><span className="flex min-w-0 items-center gap-2"><span className={`check-dot check-${item.status}`} /> <span className="truncate text-xs font-medium">{item.name}</span></span><StatusBadge status={item.status} /></AccordionTrigger><AccordionContent><p className="text-xs leading-5 text-muted-foreground">{item.detail}</p>{item.status !== "pass" && <Button variant="link" className="mt-1 h-auto p-0 text-xs" onClick={() => openIssue(item.name)}>View issue <ChevronRight /></Button>}</AccordionContent></AccordionItem>)}</Accordion>{selectedCheck && <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Issue selected: {selectedCheck}. The related sample claim is highlighted in the article.</p>}</section>
          <section className="review-panel"><h2 className="text-sm font-semibold">Review history</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Version {draft.version} · {draft.comments.length ? `${draft.comments.length} comment${draft.comments.length === 1 ? "" : "s"}` : "No feedback yet"}</p>{draft.comments.map((item, index) => <p key={`${index}-${item}`} className="mt-2 rounded-md bg-muted p-2 text-xs leading-5">{item}</p>)}</section>
        </aside>
      </div>

      <div className="review-action-bar"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-primary" /><span>Human approval required</span></div><div className="flex flex-wrap gap-2"><div className="relative"><details className="export-menu"><summary className="export-summary"><ArrowDownToLine className="size-4" />Export<ChevronDown className="size-3" /></summary><div className="export-options">{["Copy", "Markdown", "HTML", "DOCX", "JSON-LD"].map((format) => <button key={format} type="button" onClick={() => void resolveExport(format)}>{format}</button>)}</div></details></div>{canEditDraft(role) && <Button variant="outline" onClick={() => setCommentOpen(true)}><MessageSquareText />Request changes</Button>}{canApprove(role) && <Button onClick={() => setApprovalOpen(true)} disabled={request.status === "Approved"}><CheckCheck />{request.status === "Approved" ? "Approved" : "Approve"}</Button>}</div></div>

      <Dialog open={commentOpen} onOpenChange={setCommentOpen}><DialogContent><DialogHeader><DialogTitle>Request changes</DialogTitle><DialogDescription>Leave clear, specific guidance for the author. This sample feedback is saved locally.</DialogDescription></DialogHeader><Textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What should be revised?" rows={5} /><DialogFooter><Button variant="outline" onClick={() => setCommentOpen(false)}>Cancel</Button><Button onClick={() => void submitFeedback()} disabled={busy}>{busy ? "Saving…" : "Send feedback"}</Button></DialogFooter></DialogContent></Dialog>
      <AlertDialog open={approvalOpen} onOpenChange={setApprovalOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Approve this sample draft?</AlertDialogTitle><AlertDialogDescription>Approval updates the local sample request. It will not publish or send the content anywhere.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Go back</AlertDialogCancel><AlertDialogAction onClick={(event) => { event.preventDefault(); void approve(); }} disabled={busy}>{busy ? "Approving…" : "Approve draft"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}

function ReviewMeta({ label, value }: { label: string; value: string }) { return <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 font-medium text-foreground">{value}</p></div>; }

function DraftBody({ content, mode, onClaimClick }: { content: string; mode: string; onClaimClick: () => void }) {
  if (mode === "video") return <div className="space-y-5">{content.split("\n\n").map((block, index) => { const [label, ...lines] = block.split("\n"); return <div key={`${index}-${label}`} className="grid gap-2 sm:grid-cols-[130px_1fr]"><span className="text-xs font-semibold uppercase tracking-wide text-primary">{label?.startsWith("[") ? label : ""}</span><p className="text-sm leading-7 text-foreground">{lines.join(" ")}</p></div>; })}</div>;
  if (mode === "linkedin") return <div className="whitespace-pre-wrap text-sm leading-7 text-foreground">{content.split(articleClaim).map((segment, index, all) => <span key={`${index}-post`}>{segment}{index < all.length - 1 && <mark id="unsupported-claim" onClick={onClaimClick} className="claim-highlight">{articleClaim}<Badge variant="outline" className="ml-2 border-warning-border bg-warning-soft text-[10px] text-warning-foreground">Needs source</Badge></mark>}</span>)}</div>;
  return <div className="draft-prose">{content.split(/(?=^## )/m).filter(Boolean).map((section, index) => { const lines = section.split("\n\n"); const heading = lines[0]?.replace(/^## /, ""); const paragraph = lines.slice(1).join("\n\n"); return <section key={`${index}-${heading}`} id={`draft-section-${index}`}><h2>{heading}</h2><p>{paragraph.split(articleClaim).map((segment, segmentIndex, all) => <span key={`${segmentIndex}-article`}>{segment}{segmentIndex < all.length - 1 && <mark id="unsupported-claim" onClick={onClaimClick} className="claim-highlight">{articleClaim}<Badge variant="outline" className="ml-2 border-warning-border bg-warning-soft text-[10px] text-warning-foreground">Needs source</Badge></mark>}</span>)}</p>{index === 0 && <p>Well-supported operational examples deserve a clear source marker before publication. <button type="button" className="citation-marker" title="Open the supporting source in the evidence panel" onClick={() => document.querySelector(".evidence-row")?.scrollIntoView({ behavior: "smooth", block: "center" })}>1</button></p>}</section>; })}</div>;
}