import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CheckCheck, ExternalLink, Loader2, Play, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PageTitle } from "@/components/studio/StudioUi";
import { addCompetitor, approveSuggestions, dismissSuggestion, listApprovedSuggestions, listCompetitors, listLatestStudies, listSuggestions, nextMondayRun, removeCompetitor, startAnalysis, whenLabel, type ApprovedSuggestion, type Competitor, type Study, type Suggestion } from "@/services/automation";

const POLL_EVERY_MS = 8000;
const GIVE_UP_AFTER_MS = 6 * 60 * 1000;

const errorText = (error: unknown) => (typeof error === "object" && error !== null && "message" in error ? String((error as { message: unknown }).message) : "");

export function CompetitorAnalysis({ userName = "Studio user" }: { userName?: string }) {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [studies, setStudies] = useState<Study[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [approved, setApproved] = useState<ApprovedSuggestion[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [focus, setFocus] = useState("");
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [approving, setApproving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [loadedCompetitors, loadedStudies, loadedSuggestions, loadedApproved] = await Promise.all([listCompetitors(), listLatestStudies(), listSuggestions(), listApprovedSuggestions()]);
      setCompetitors(loadedCompetitors);
      setStudies(loadedStudies);
      setSuggestions(loadedSuggestions);
      setApproved(loadedApproved);
      setSelected((current) => current.filter((id) => loadedSuggestions.some((item) => item.id === id)));
      setLoadError(null);
      return loadedStudies;
    } catch (error) {
      setLoadError(errorText(error) || "Something went wrong while loading.");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  // After "Run analysis now", check every few seconds until a study newer than the click shows up.
  useEffect(() => {
    if (runningSince === null) return undefined;
    const timer = globalThis.setInterval(() => {
      void refresh().then((latest) => {
        if (latest.some((study) => new Date(study.createdAt).getTime() > runningSince)) {
          setRunningSince(null);
          toast.success("Analysis finished. The results are up to date.");
        } else if (Date.now() - runningSince > GIVE_UP_AFTER_MS) {
          setRunningSince(null);
          toast.info("Still no new results. Check the Executions tab in n8n to see what happened.");
        }
      });
    }, POLL_EVERY_MS);
    return () => globalThis.clearInterval(timer);
  }, [runningSince, refresh]);

  const lastRun = useMemo(() => studies.reduce<string | null>((latest, study) => (latest === null || study.createdAt > latest ? study.createdAt : latest), null), [studies]);
  const nextRun = useMemo(() => nextMondayRun(), []);
  const nextRunLabel = `${nextRun.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}, 9:00 AM`;

  const add = async () => {
    if (!name.trim() || !website.trim()) { toast.error("Enter a competitor name and website."); return; }
    try {
      await addCompetitor({ name: name.trim(), website: website.trim(), focus: focus.trim() });
      setName(""); setWebsite(""); setFocus("");
      await refresh();
      toast.success("Competitor added. It is included in the next analysis.");
    } catch { toast.error("The competitor couldn't be saved. Is Supabase running?"); }
  };

  const remove = async (id: string) => {
    try { await removeCompetitor(id); await refresh(); } catch { toast.error("The competitor couldn't be removed."); }
  };

  const run = async () => {
    try {
      setRunningSince(await startAnalysis(userName));
      toast.info("Analysis started. This usually takes 1 to 3 minutes.");
    } catch { toast.error("Couldn't reach n8n. Check that n8n is running and the workflow is published."); }
  };

  const dismiss = async (id: string) => {
    try { await dismissSuggestion(id); setSuggestions((current) => current.filter((item) => item.id !== id)); setSelected((current) => current.filter((item) => item !== id)); } catch { toast.error("The suggestion couldn't be dismissed."); }
  };

  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const allSelected = suggestions.length > 0 && selected.length === suggestions.length;

  const approve = async () => {
    if (selected.length === 0) return;
    setApproving(true);
    try {
      const count = selected.length;
      await approveSuggestions(selected, userName);
      setSelected([]);
      await refresh();
      toast.success(`${count} suggestion${count === 1 ? "" : "s"} approved. ${count === 1 ? "It is" : "They are"} ready to publish.`);
    } catch (error) {
      const message = errorText(error);
      toast.error(/approved_by|approved_at|status_check|check constraint/i.test(message) ? "The database needs the approval update first. Run the suggestion-approval SQL in Supabase Studio." : "The suggestions couldn't be approved. Please try again.");
    } finally { setApproving(false); }
  };

  const running = runningSince !== null;

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Weekly intelligence" title="Competitor Analysis" description="Track competitors, study the market and approve what to publish next." action={<Button onClick={() => void run()} disabled={running}>{running ? <Loader2 className="animate-spin" /> : <Play />}{running ? "Analysis running…" : "Run analysis now"}</Button>} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border bg-card px-4 py-3 text-sm">
        <span className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-muted-foreground" />Runs automatically every Monday at 9:00 AM</span>
        <span className="text-muted-foreground">Next run: {nextRunLabel}</span>
        <span className="text-muted-foreground">Last run: {lastRun ? whenLabel(lastRun) : "not yet"}</span>
      </div>

      {loadError && <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">{loadError} <button type="button" className="font-medium underline" onClick={() => void refresh()}>Try again</button></div>}

      <section aria-label="Competitors" className="space-y-3">
        <h2 className="text-sm font-semibold">Competitors</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <Input placeholder="Competitor name" aria-label="Competitor name" value={name} onChange={(event) => setName(event.target.value)} />
          <Input placeholder="Website" aria-label="Website" value={website} onChange={(event) => setWebsite(event.target.value)} />
          <Input placeholder="Content focus" aria-label="Content focus" value={focus} onChange={(event) => setFocus(event.target.value)} />
          <Button onClick={() => void add()}><Plus />Add competitor</Button>
        </div>
        <div className="rounded-lg border">
          {loading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
          {!loading && competitors.length === 0 && <p className="p-6 text-sm text-muted-foreground">No competitors added yet.</p>}
          {competitors.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 border-b p-4 last:border-b-0">
              <div className="min-w-0">
                <p className="font-medium">{item.name}</p>
                <a href={item.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:underline">{item.website}<ExternalLink className="h-3 w-3" /></a>
              </div>
              <div className="flex items-center gap-3">
                {item.focus && <Badge variant="secondary">{item.focus}</Badge>}
                <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={() => void remove(item.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Automation results" className="space-y-3">
        <h2 className="text-sm font-semibold">Automation results</h2>
        {!loading && studies.length === 0 && <p className="rounded-lg border p-6 text-sm text-muted-foreground">No analysis has run yet. Click “Run analysis now”, or wait for Monday’s automatic run.</p>}
        <div className="grid gap-4 lg:grid-cols-3">
          {studies.map((study) => (
            <article key={study.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{study.subject}</h3><span className="text-xs text-muted-foreground">{study.when}</span></div>
              <p className="mt-2 text-sm leading-6">{study.summary || "No summary."}</p>
              {!study.readable && <p className="mt-2 text-xs text-muted-foreground">None of the pages could be read this time.</p>}
              {study.themes.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{study.themes.map((theme) => <Badge key={theme} variant="secondary">{theme}</Badge>)}</div>}
              {study.subjects.length > 0 && <ul className="mt-3 space-y-2 text-xs">{study.subjects.map((item) => <li key={item.name}><span className="font-medium">{item.name}: </span><span className="text-muted-foreground">{item.summary}</span></li>)}</ul>}
              {study.strengths.length > 0 && <div className="mt-3"><p className="text-xs font-medium">Strengths</p><ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted-foreground">{study.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div>}
              {study.gaps.length > 0 && <div className="mt-3"><p className="text-xs font-medium">Gaps</p><ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted-foreground">{study.gaps.map((gap) => <li key={gap}>{gap}</li>)}</ul></div>}
              {study.pages.length > 0 && <details className="mt-3 text-xs"><summary className="cursor-pointer font-medium">Pages read ({study.pages.length})</summary><ul className="mt-1 space-y-1 text-muted-foreground">{study.pages.map((page) => <li key={page} className="break-all">{page}</li>)}</ul></details>}
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Suggested content" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div><h2 className="text-sm font-semibold">Suggested content</h2><p className="mt-1 text-xs text-muted-foreground">Ideas from the weekly automation. Tick the ones you want, then approve.</p></div>
          {suggestions.length > 0 && <label className="flex items-center gap-2 text-xs text-muted-foreground"><Checkbox aria-label="Select all suggestions" checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false} onCheckedChange={(checked) => setSelected(checked === true ? suggestions.map((item) => item.id) : [])} />Select all</label>}
        </div>
        {!loading && suggestions.length === 0 && <p className="rounded-lg border p-6 text-sm text-muted-foreground">No new suggestions. They appear after an analysis runs.</p>}
        {suggestions.length > 0 && (
          <div className="rounded-lg border">
            {suggestions.map((item) => (
              <div key={item.id} className="flex items-start gap-3 border-b p-4">
                <Checkbox className="mt-1" aria-label={`Select ${item.title}`} checked={selected.includes(item.id)} onCheckedChange={() => toggle(item.id)} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.reason}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="secondary">{item.format}</Badge><Badge variant="outline">{item.persona}</Badge></div>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Dismiss ${item.title}`} onClick={() => void dismiss(item.id)}><X className="h-4 w-4" /></Button>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 bg-muted/40 p-4">
              <span className="text-sm text-muted-foreground">{selected.length} of {suggestions.length} selected</span>
              <Button onClick={() => void approve()} disabled={selected.length === 0 || approving}>{approving ? <Loader2 className="animate-spin" /> : <CheckCheck />}Approve selected{selected.length > 0 ? ` (${selected.length})` : ""}</Button>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Approved suggestions" className="space-y-3">
        <div><h2 className="text-sm font-semibold">Approved, ready to publish</h2><p className="mt-1 text-xs text-muted-foreground">Publishing to WordPress and HubSpot will appear here once access is connected.</p></div>
        {!loading && approved.length === 0 && <p className="rounded-lg border p-6 text-sm text-muted-foreground">Nothing approved yet.</p>}
        {approved.length > 0 && (
          <div className="rounded-lg border">
            {approved.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 border-b p-4 last:border-b-0">
                <div className="min-w-0">
                  <p className="font-medium">{item.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="secondary">{item.format}</Badge><Badge variant="outline">{item.persona}</Badge></div>
                </div>
                <div className="shrink-0 text-right text-xs text-muted-foreground"><Badge>{item.status === "Published" ? "Published" : "Ready to publish"}</Badge>{item.approvedBy && <p className="mt-2">{item.approvedBy}{item.approvedWhen ? ` · ${item.approvedWhen}` : ""}</p>}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
