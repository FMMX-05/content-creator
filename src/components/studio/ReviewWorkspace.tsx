import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Copy,
  FileText,
  MessageSquareText,
  Save,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  approveDraft,
  completeFeedback,
  exportDraft,
  getDraft,
  getRequest,
  listSources,
  saveDraftEdits,
  sendFeedback,
} from "@/services/api";
import type {
  ContentRequest,
  DraftContent,
  EvidenceSource,
  FeedbackComment,
  GuardrailCheck,
  UserRole,
} from "@/types/content";
import { canApprove, canEditDraft } from "@/lib/permissions";
import { roleUsers } from "@/lib/users";
import { ExportMenu } from "@/components/studio/ExportMenu";
import { ReviewRequests } from "@/components/studio/ReviewRequests";
import { SeoMetaCard } from "@/components/studio/SeoMetaCard";
import { StatusBadge } from "@/components/studio/StudioUi";

const exportFormats = ["Copy", "Markdown", "HTML", "DOCX", "JSON-LD"];

/** Finds a quoted piece of text in a draft, ignoring differences in spaces and line breaks. */
function findQuote(text: string, quote: string): { index: number; length: number } | null {
  const words = quote.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const match = new RegExp(words.map(escapeRegExp).join("\\s+")).exec(text);
  return match ? { index: match.index, length: match[0].length } : null;
}

type IssueMark = { name: string; quote: string };

const issueDomId = (name: string) =>
  `issue-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Renders text and wraps every flagged sentence in a clickable highlight. */
function HighlightedText({
  text,
  marks,
  activeName,
  onSelect,
}: {
  text: string;
  marks: IssueMark[];
  activeName: string | null;
  onSelect: (name: string) => void;
}) {
  const present = marks.filter((mark) => text.includes(mark.quote));
  if (present.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${present.map((mark) => escapeRegExp(mark.quote)).join("|")})`);
  return (
    <>
      {text.split(pattern).map((part, index) => {
        const mark = index % 2 === 1 ? present.find((item) => item.quote === part) : undefined;
        if (!mark) return <span key={index}>{part}</span>;
        const active = mark.name === activeName;
        return (
          <mark
            key={index}
            id={issueDomId(mark.name)}
            tabIndex={0}
            role="button"
            aria-label={`Flagged by ${mark.name}. Open details.`}
            data-active={active ? "true" : undefined}
            onClick={() => onSelect(mark.name)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(mark.name);
              }
            }}
            className={`claim-highlight ${active ? "claim-highlight-active" : ""}`}
          >
            {part}
            <Badge
              variant="outline"
              className="ml-2 border-warning-border bg-warning-soft text-[10px] text-warning-foreground"
            >
              Needs review
            </Badge>
          </mark>
        );
      })}
    </>
  );
}

export function ReviewWorkspace({
  requestId,
  role,
  onUpdate,
  onBack,
}: {
  requestId: string;
  role: UserRole;
  onUpdate: (request: ContentRequest | undefined) => void;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState<DraftContent | null>(null);
  // The last saved copy. Comparing against it tells us if the text has really changed.
  const [savedDraft, setSavedDraft] = useState<DraftContent | null>(null);
  const [request, setRequest] = useState<ContentRequest | null>(null);
  const [sources, setSources] = useState<EvidenceSource[]>([]);
  const [tab, setTab] = useState("article");
  const [commentOpen, setCommentOpen] = useState(false);
  const [quote, setQuote] = useState(""); // text the open comment is about
  const [pendingQuote, setPendingQuote] = useState(""); // text currently selected in the draft
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [editable, setEditable] = useState(false);
  const [expandedEvidence, setExpandedEvidence] = useState<string | null>(null);
  const [selectedCheck, setSelectedCheck] = useState<string | null>(null);
  const [scrollRequest, setScrollRequest] = useState<{ name: string; n: number } | null>(null);
  const scrollCount = useRef(0);
  const [editRequest, setEditRequest] = useState<{ quote: string; n: number } | null>(null);
  const editCount = useRef(0);

  useEffect(() => {
    let active = true;
    void Promise.all([getDraft(requestId), getRequest(requestId), listSources()]).then(
      ([loadedDraft, loadedRequest, loadedSources]) => {
        if (!active) return;
        setDraft(loadedDraft ?? null);
        setSavedDraft(loadedDraft ?? null);
        setRequest(loadedRequest ?? null);
        setSources(loadedSources);
      },
    );
    return () => {
      active = false;
    };
  }, [requestId]);

  const evidence = useMemo(
    () => sources.filter((source) => draft?.evidenceIds.includes(source.id)),
    [sources, draft?.evidenceIds],
  );

  // Runs after React has switched tab / left edit mode, so the highlighted sentence exists.
  useEffect(() => {
    if (!scrollRequest) return;
    const target = document.getElementById(issueDomId(scrollRequest.name));
    if (!target) {
      toast.info("That sentence is no longer in the draft. It may have been edited.");
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
  }, [scrollRequest]);

  // "Update request": open the draft editor and select the text the request is about.
  useEffect(() => {
    if (!editRequest) return;
    const box = document.getElementById("draft-editor") as HTMLTextAreaElement | null;
    if (!box) return;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box.focus({ preventScroll: true });
    const found = editRequest.quote ? findQuote(box.value, editRequest.quote) : null;
    if (found) {
      box.setSelectionRange(found.index, found.index + found.length);
      box.scrollTop = Math.max(
        0,
        (found.index / Math.max(1, box.value.length)) * box.scrollHeight - box.clientHeight / 2,
      );
    }
  }, [editRequest]);
  if (!draft || !request)
    return (
      <div className="space-y-5">
        <div className="h-7 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-56 animate-pulse rounded-lg bg-muted" />
        <p className="text-sm text-muted-foreground">Loading draft…</p>
      </div>
    );

  const me = roleUsers[role];
  const dirty =
    savedDraft !== null &&
    (draft.article !== savedDraft.article ||
      draft.linkedIn !== savedDraft.linkedIn ||
      draft.video !== savedDraft.video);
  const feedbackHistory = [...draft.comments].reverse(); // newest first

  const content =
    tab === "article"
      ? draft.article
      : tab === "linkedin"
        ? draft.linkedIn
        : tab === "video"
          ? draft.video
          : "";
  const changeContent = (value: string) =>
    setDraft({
      ...draft,
      article: tab === "article" ? value : draft.article,
      linkedIn: tab === "linkedin" ? value : draft.linkedIn,
      video: tab === "video" ? value : draft.video,
    });
  const resolveExport = async (format: string) => {
    try {
      const text = await exportDraft(requestId, format);
      if (format === "Copy") {
        await navigator.clipboard.writeText(tab === "schema" ? draft.schema : content);
        toast.success("Draft copied to clipboard.");
        return;
      }
      const filename = `${requestId.toLowerCase()}-${format.toLowerCase().replaceAll(" ", "-")}.${format === "JSON-LD" ? "json" : format === "HTML" ? "html" : format === "Markdown" ? "md" : "txt"}`;
      const mime =
        format === "JSON-LD"
          ? "application/ld+json"
          : format === "HTML"
            ? "text/html"
            : "text/plain";
      const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(`${format} downloaded.`);
      if (format === "DOCX")
        toast.info("This export is plain text; Word formatting is not included.");
    } catch {
      toast.error("Export wasn't available. Please try again.");
    }
  };
  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Clipboard access isn't available in this preview.");
    }
  };
  const captureSelection = (event: MouseEvent<HTMLElement>) => {
    const selection = window.getSelection();
    const text = selection?.toString().replace(/\s+/g, " ").trim() ?? "";
    if (
      !selection ||
      selection.isCollapsed ||
      text.length < 3 ||
      !event.currentTarget.contains(selection.anchorNode)
    ) {
      setPendingQuote("");
      return;
    }
    setPendingQuote(text.slice(0, 280));
  };
  const changeCommentOpen = (open: boolean) => {
    setCommentOpen(open);
    if (!open) setQuote("");
  };
  const submitFeedback = async () => {
    if (!comment.trim()) {
      toast.error("Add a comment before requesting changes.");
      return;
    }
    setBusy(true);
    try {
      const updated = await sendFeedback(requestId, comment.trim(), { name: me.name, role }, quote);
      // Only the comments change. Keep the version and any text still being edited.
      setDraft((current) => (current ? { ...current, comments: updated.comments } : current));
      const nextRequest = await getRequest(requestId);
      setRequest(nextRequest ?? null);
      onUpdate(nextRequest);
      setComment("");
      setPendingQuote("");
      changeCommentOpen(false);
      toast.success("Feedback saved. The author can revise this draft.");
    } catch {
      toast.error("Feedback couldn't be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const saveChanges = async () => {
    setBusy(true);
    try {
      const saved = await saveDraftEdits(
        requestId,
        { article: draft.article, linkedIn: draft.linkedIn, video: draft.video },
        me.name,
      );
      setDraft(saved);
      setSavedDraft(saved);
      const nextRequest = await getRequest(requestId);
      setRequest(nextRequest ?? null);
      onUpdate(nextRequest);
      toast.success(`Draft saved as version ${saved.version}.`);
    } catch {
      toast.error("Changes couldn't be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const discardChanges = () => {
    if (!savedDraft) return;
    setDraft({
      ...draft,
      article: savedDraft.article,
      linkedIn: savedDraft.linkedIn,
      video: savedDraft.video,
    });
  };
  const openRequest = (item: FeedbackComment) => {
    const fields = [
      ["article", draft.article],
      ["linkedin", draft.linkedIn],
      ["video", draft.video],
    ] as const;
    const quote = item.quote ?? "";
    const hit = quote ? fields.find(([, text]) => findQuote(text, quote)) : undefined;
    if (quote && !hit)
      toast.info("The quoted text is no longer in the draft. Opened it for editing.");
    editCount.current += 1;
    setTab(hit ? hit[0] : "article");
    setEditable(true);
    setEditRequest({ quote: hit ? quote : "", n: editCount.current });
  };
  const completeRequests = async () => {
    setBusy(true);
    try {
      const updated = await completeFeedback(requestId, me.name);
      setDraft((current) => (current ? { ...current, comments: updated.comments } : current));
      const nextRequest = await getRequest(requestId);
      setRequest(nextRequest ?? null);
      onUpdate(nextRequest);
      toast.success("Review requests marked as completed.");
    } catch {
      toast.error("Couldn't update the review requests. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const approve = async () => {
    setBusy(true);
    try {
      const updated = await approveDraft(requestId);
      setRequest(updated ?? null);
      onUpdate(updated);
      setApprovalOpen(false);
      toast.success("Draft approved.");
    } catch {
      toast.error("Approval couldn't be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const openIssue = (check: GuardrailCheck) => {
    if (!check.issue) return;
    scrollCount.current += 1;
    setSelectedCheck(check.name);
    setEditable(false); // the highlight only exists in read mode
    setTab(check.issue.tab);
    setScrollRequest({ name: check.name, n: scrollCount.current });
  };
  const issueMarks: IssueMark[] = draft.guardrails.flatMap((check) =>
    check.issue && check.status !== "pass" ? [{ name: check.name, quote: check.issue.quote }] : [],
  );
  const activeCheck = draft.guardrails.find((check) => check.name === selectedCheck && check.issue);
  const warningCount = draft.guardrails.filter((check) => check.status !== "pass").length;
  const flaggedCount = issueMarks.length;

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="-ml-3 mb-3 text-muted-foreground"
          >
            ← Back to dashboard
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="request-id">
              {request.id}
            </Badge>
            <StatusBadge status={request.status} />
          </div>
          <h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-8 text-foreground">
            {draft.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Draft · Version {draft.version} · {request.persona}
            {dirty && " · Unsaved edits"}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start xl:self-center">
          <Button variant="outline" size="sm" onClick={() => resolveExport("Copy")}>
            <Copy />
            Copy
          </Button>
          <Button variant="outline" size="sm" onClick={() => resolveExport("Markdown")}>
            <ArrowDownToLine />
            Export
          </Button>
        </div>
      </div>
      <div className="mb-5 flex items-start gap-3 rounded-md border border-info-border bg-info-soft px-4 py-3">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="text-sm font-medium text-foreground">
          Nothing goes live without human approval.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[220px_minmax(360px,1fr)] xl:grid-rows-[auto_1fr] 2xl:grid-cols-[260px_minmax(400px,1fr)_285px] 2xl:grid-rows-[auto]">
        <aside className="space-y-4 xl:col-start-1 xl:row-start-1 2xl:sticky 2xl:top-24 2xl:max-h-[calc(100vh-7rem)] 2xl:overflow-y-auto">
          <section className="review-panel">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Brief summary</h2>
              <FileText className="size-4 text-muted-foreground" />
            </div>
            <div className="space-y-3 text-sm">
              <ReviewMeta label="Persona" value={request.persona} />
              <ReviewMeta label="Format" value={request.format} />
              <ReviewMeta label="Owner" value={request.author} />
              <ReviewMeta label="Last updated" value={request.updatedAt} />
            </div>
          </section>
          <section className="review-panel">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Evidence</h2>
              <Badge variant="secondary">{evidence.length} sources</Badge>
            </div>
            <div className="space-y-2">
              {evidence.map((source) => (
                <button
                  key={source.id}
                  onClick={() =>
                    setExpandedEvidence(expandedEvidence === source.id ? null : source.id)
                  }
                  className="evidence-row w-full text-left"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium leading-5 text-foreground">
                      {source.title}
                    </span>
                    <ChevronDown
                      className={`mt-1 size-3 shrink-0 text-muted-foreground transition-transform ${expandedEvidence === source.id ? "rotate-180" : ""}`}
                    />
                  </span>
                  <span className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                    <span>{source.collection}</span>
                    <span>{Math.round(source.relevance * 100)}% match</span>
                  </span>
                  {expandedEvidence === source.id && (
                    <span className="mt-3 block border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
                      “{source.passage}”
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        </aside>

        <section className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 2xl:row-span-1">
          <Tabs value={tab} onValueChange={setTab}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList className="h-auto flex-wrap justify-start">
                <TabsTrigger value="article">Article</TabsTrigger>
                <TabsTrigger value="linkedin">LinkedIn</TabsTrigger>
                <TabsTrigger value="video">Video script</TabsTrigger>
                <TabsTrigger value="schema">Schema & FAQ</TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    className="size-3.5 accent-primary"
                    checked={editable}
                    onChange={(event) => setEditable(event.target.checked)}
                  />
                  Edit draft
                </label>
                {dirty && (
                  <>
                    <Button size="sm" variant="ghost" onClick={discardChanges} disabled={busy}>
                      Discard
                    </Button>
                    <Button size="sm" onClick={() => void saveChanges()} disabled={busy}>
                      <Save />
                      Save as v{draft.version + 1}
                    </Button>
                  </>
                )}
                <Badge variant="outline">v{draft.version}</Badge>
              </div>
            </div>
            {(["article", "linkedin", "video"] as const).map((key) => (
              <TabsContent key={key} value={key} className="mt-4">
                <div className="editor-panel">
                  <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {key === "article"
                          ? "Long-form article"
                          : key === "linkedin"
                            ? "LinkedIn post"
                            : "Video script"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Draft · {content.trim().split(/\s+/).filter(Boolean).length} words
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy text"
                      onClick={() => resolveExport("Copy")}
                    >
                      <Copy />
                    </Button>
                  </div>
                  {editable ? (
                    <Textarea
                      id="draft-editor"
                      className="min-h-[650px] resize-y border-0 p-0 text-sm leading-7 shadow-none focus-visible:ring-0"
                      value={content}
                      onChange={(event) => changeContent(event.target.value)}
                    />
                  ) : (
                    <div onMouseUp={captureSelection}>
                      <DraftBody
                        content={content}
                        mode={key}
                        marks={issueMarks}
                        activeName={selectedCheck}
                        onSelect={setSelectedCheck}
                      />
                    </div>
                  )}
                  {pendingQuote && canEditDraft(role) && !editable && (
                    <div className="selection-bar">
                      <span className="min-w-0 truncate italic">“{pendingQuote}”</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setQuote(pendingQuote);
                          setCommentOpen(true);
                        }}
                      >
                        Comment on selection
                      </Button>
                    </div>
                  )}
                </div>
                {activeCheck?.issue && activeCheck.issue.tab === key && (
                  <div className="claim-detail mt-3" role="status">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-warning-foreground">
                        {activeCheck.name} · needs attention
                      </span>
                      <button
                        type="button"
                        aria-label="Close issue detail"
                        className="text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => setSelectedCheck(null)}
                      >
                        Close
                      </button>
                    </div>
                    <IssueDetail issue={activeCheck.issue} />
                    <Button
                      variant="link"
                      className="mt-2 h-auto p-0 text-xs"
                      onClick={() =>
                        document
                          .getElementById("guardrail-report")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                    >
                      Back to guardrail report
                    </Button>
                  </div>
                )}
              </TabsContent>
            ))}
            <TabsContent value="schema" className="mt-4">
              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                <div className="min-w-0 space-y-4">
                  <div className="editor-panel">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-semibold">Article structured data</h2>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(draft.schema, "JSON-LD")}
                      >
                        <Copy />
                        Copy JSON-LD
                      </Button>
                    </div>
                    <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-6 text-foreground">
                      <code>{draft.schema}</code>
                    </pre>
                  </div>
                  <div className="editor-panel">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-semibold">Frequently asked questions</h2>
                      <Badge variant="secondary">{draft.faqs.length} answers</Badge>
                    </div>
                    <div className="divide-y divide-border">
                      {draft.faqs.map((faq) => (
                        <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-4">
                            <h3 className="text-sm font-medium leading-6 text-foreground">
                              {faq.question}
                            </h3>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8 shrink-0"
                              aria-label={`Copy answer for ${faq.question}`}
                              onClick={() =>
                                copyText(`${faq.question}\n\n${faq.answer}`, "FAQ answer")
                              }
                            >
                              <Copy />
                            </Button>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {faq.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <SeoMetaCard
                  metaDescription={draft.metaDescription}
                  keywords={draft.keywords}
                  onCopy={(text, label) => copyText(text, label)}
                />
              </div>
            </TabsContent>
          </Tabs>
          <ReviewRequests
            comments={draft.comments}
            canEdit={canEditDraft(role)}
            busy={busy}
            onUpdate={openRequest}
            onComplete={() => void completeRequests()}
          />
        </section>

        <aside className="space-y-4 xl:col-start-1 xl:row-start-2 2xl:col-start-3 2xl:row-start-1 2xl:sticky 2xl:top-24 2xl:max-h-[calc(100vh-7rem)] 2xl:overflow-y-auto">
          <section className="review-panel" id="guardrail-report">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Guardrail report</h2>
              <Badge variant="outline" className="score-pill">
                <ShieldCheck className="size-3" />
                86 / 100
              </Badge>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-md bg-warning-soft px-3 py-3">
              <AlertTriangle className="size-4 shrink-0 text-warning-foreground" />
              <p className="text-xs leading-5 text-foreground">
                {warningCount === 0
                  ? "All checks passed"
                  : `${warningCount} warning${warningCount === 1 ? "" : "s"} · ${flaggedCount} flagged sentence${flaggedCount === 1 ? "" : "s"}`}
              </p>
            </div>
            <Accordion type="multiple" className="mt-2">
              {draft.guardrails.map((item) => (
                <AccordionItem key={item.name} value={item.name} className="border-b-border">
                  <AccordionTrigger className="gap-2 py-3 text-left hover:no-underline">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={`check-dot check-${item.status}`} />{" "}
                      <span className="truncate text-xs font-medium">{item.name}</span>
                    </span>
                    <StatusBadge status={item.status} />
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-xs leading-5 text-muted-foreground">{item.detail}</p>
                    {item.issue && item.status !== "pass" && (
                      <>
                        <IssueDetail issue={item.issue} />
                        <Button
                          variant="link"
                          className="mt-1 h-auto p-0 text-xs"
                          onClick={() => openIssue(item)}
                        >
                          View issue <ChevronRight />
                        </Button>
                      </>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
          <section className="review-panel" id="review-history">
            <h2 className="text-sm font-semibold">Review history</h2>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Version {draft.version} ·{" "}
              {draft.comments.length
                ? `${draft.comments.length} comment${draft.comments.length === 1 ? "" : "s"}`
                : request.status === "Changes Requested"
                  ? "No written feedback recorded"
                  : "No feedback yet"}
            </p>
            <ul className="mt-2 space-y-2">
              {feedbackHistory.map((item) => (
                <li key={item.id} className="rounded-md bg-muted p-2.5 text-xs leading-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{item.author}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {item.createdAt}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {item.role} · requested changes
                  </p>
                  {item.quote && (
                    <p className="mt-1.5 border-l-2 border-border pl-2 italic text-muted-foreground">
                      “{item.quote}”
                    </p>
                  )}
                  <p className="mt-1.5 text-foreground">{item.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="review-action-bar">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          <span>Human approval required</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu formats={exportFormats} onSelect={(format) => void resolveExport(format)} />
          {canEditDraft(role) && (
            <Button variant="outline" onClick={() => setCommentOpen(true)}>
              <MessageSquareText />
              Request changes
            </Button>
          )}
          {canApprove(role) && (
            <Button onClick={() => setApprovalOpen(true)} disabled={request.status === "Approved"}>
              <CheckCheck />
              {request.status === "Approved" ? "Approved" : "Approve"}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={commentOpen} onOpenChange={changeCommentOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Request changes</DialogTitle>
            <DialogDescription>
              Leave clear, specific guidance for the author. This feedback is saved locally.
            </DialogDescription>
          </DialogHeader>
          {quote && (
            <div className="rounded-md border-l-2 border-primary bg-muted px-3 py-2 text-xs">
              <p className="font-semibold">Comment on this text</p>
              <p className="mt-1 italic">“{quote}”</p>
              <button
                type="button"
                className="mt-1 text-[11px] underline"
                onClick={() => setQuote("")}
              >
                Remove selection
              </button>
            </div>
          )}
          <Textarea
            className="min-h-56 resize-y"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="What should be revised?"
            rows={10}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => changeCommentOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void submitFeedback()} disabled={busy}>
              {busy ? "Saving…" : "Send feedback"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={approvalOpen} onOpenChange={setApprovalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              Approval updates the request. It will not publish or send the content anywhere.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void approve();
              }}
              disabled={busy}
            >
              {busy ? "Approving…" : "Approve draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReviewMeta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium text-foreground">{value}</p>
    </div>
  );
}

function IssueDetail({ issue }: { issue: NonNullable<GuardrailCheck["issue"]> }) {
  return (
    <dl className="mt-2 space-y-2 text-xs leading-5">
      <div>
        <dt className="font-semibold text-foreground">Rule broken</dt>
        <dd className="text-muted-foreground">{issue.rule}</dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">Flagged text</dt>
        <dd className="rounded-sm bg-muted px-2 py-1 italic text-foreground">“{issue.quote}”</dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">Suggested fix</dt>
        <dd className="text-muted-foreground">{issue.suggestion}</dd>
      </div>
    </dl>
  );
}

function DraftBody({
  content,
  mode,
  marks,
  activeName,
  onSelect,
}: {
  content: string;
  mode: string;
  marks: IssueMark[];
  activeName: string | null;
  onSelect: (name: string) => void;
}) {
  const highlight = (text: string) => (
    <HighlightedText text={text} marks={marks} activeName={activeName} onSelect={onSelect} />
  );
  if (mode === "video")
    return (
      <div className="space-y-5">
        {content.split("\n\n").map((block, index) => {
          const [label, ...lines] = block.split("\n");
          return (
            <div key={`${index}-${label}`} className="grid gap-2 sm:grid-cols-[130px_1fr]">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                {label?.startsWith("[") ? label : ""}
              </span>
              <p className="text-sm leading-7 text-foreground">{highlight(lines.join(" "))}</p>
            </div>
          );
        })}
      </div>
    );
  if (mode === "linkedin")
    return (
      <div className="whitespace-pre-wrap text-sm leading-7 text-foreground">
        {highlight(content)}
      </div>
    );
  return (
    <div className="draft-prose">
      {content
        .split(/(?=^## )/m)
        .filter(Boolean)
        .map((section, index) => {
          const lines = section.split("\n\n");
          const heading = lines[0]?.replace(/^## /, "");
          const paragraph = lines.slice(1).join("\n\n");
          return (
            <section key={`${index}-${heading}`} id={`draft-section-${index}`}>
              <h2>{heading}</h2>
              <p>{highlight(paragraph)}</p>
              {index === 0 && (
                <p>
                  Well-supported operational examples deserve a clear source marker before
                  publication.{" "}
                  <button
                    type="button"
                    className="citation-marker"
                    title="Open the supporting source in the evidence panel"
                    onClick={() =>
                      document
                        .querySelector(".evidence-row")
                        ?.scrollIntoView({ behavior: "smooth", block: "center" })
                    }
                  >
                    1
                  </button>
                </p>
              )}
            </section>
          );
        })}
    </div>
  );
}
