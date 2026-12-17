import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Clock3,
  FileCheck2,
  FileText,
  Filter,
  Gauge,
  Headphones,
  Library,
  LockKeyhole,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { mockAuditLog, mockRequests, mockSources } from "@/data/mockData";
import { useDismissable } from "@/hooks/use-dismissable";
import { groupByFormat } from "@/lib/groupRequests";
import { workspaceBrand } from "@/lib/brand";
import { roleUsers } from "@/lib/users";
import { canManageKnowledge, canManageSettings } from "@/lib/permissions";
import { getAuditLog, listRequests, listSources, uploadSource } from "@/services/api";
import type {
  AuditEntry,
  ContentRequest,
  EvidenceSource,
  RequestStatus,
  SourceUploadInput,
  UserRole,
} from "@/types/content";
import { PageTitle, StatCard, StatusBadge, EmptyState } from "@/components/studio/StudioUi";
import { ConflictsSection } from "@/components/studio/ConflictsSection";
import { PhraseInput } from "@/components/studio/PhraseInput";
import { RequestComposer } from "@/components/studio/RequestComposer";
import { ReviewWorkspace } from "@/components/studio/ReviewWorkspace";
import { CompetitorAnalysis } from "@/components/studio/CompetitorAnalysis";
import { MxaiPage } from "@/components/studio/MxaiPage";

type Screen =
  | "Dashboard"
  | "New Request"
  | "Content Library"
  | "Competitor Analysis"
  | "Knowledge Base"
  | "Voice & Guardrails"
  | "Audit Log"
  | "MXAI"
  | "Settings"
  | "Review Workspace"
  | "Generation Progress";
const navItems: { name: Screen; icon: typeof Gauge; group: string }[] = [
  { name: "Dashboard", icon: Gauge, group: "WORKSPACE" },
  { name: "New Request", icon: Plus, group: "WORKSPACE" },
  { name: "Content Library", icon: Library, group: "WORKSPACE" },
  { name: "Competitor Analysis", icon: Search, group: "WORKSPACE" },
  { name: "Knowledge Base", icon: BookOpen, group: "STUDIO SETTINGS" },
  { name: "Voice & Guardrails", icon: ShieldCheck, group: "STUDIO SETTINGS" },
  { name: "Audit Log", icon: ClipboardList, group: "ADMINISTRATION" },
  { name: "MXAI", icon: Sparkles, group: "ADMINISTRATION" },
  { name: "Settings", icon: Settings, group: "ADMINISTRATION" },
];
const roleDetails: Record<UserRole, { name: string; title: string; initials: string }> = {
  Editor: { name: "Maya Chen", title: "Content editor", initials: "MC" },
  Approver: { name: "Jordan Lee", title: "Approver", initials: "JL" },
  "Knowledge Admin": { name: "Alex Rivera", title: "Knowledge admin", initials: "AR" },
  Administrator: { name: "Taylor Morgan", title: "Administrator", initials: "TM" },
};
const statuses: RequestStatus[] = ["Generating", "In Review", "Changes Requested", "Approved"];

export function ContentStudio() {
  const [entered, setEntered] = useState(false);
  const [role, setRole] = useState<UserRole>("Editor");
  const [screen, setScreen] = useState<Screen>("Dashboard");
  const [requests, setRequests] = useState<ContentRequest[]>(mockRequests);
  const [sources, setSources] = useState<EvidenceSource[]>(mockSources);
  const [audit, setAudit] = useState<AuditEntry[]>(mockAuditLog);
  const [selectedId, setSelectedId] = useState("CG-2048");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  useDismissable(notificationsRef, notificationsOpen, () => setNotificationsOpen(false));
  useDismissable(userRef, userOpen, () => setUserOpen(false));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeFilters, setActiveFilters] = useState<RequestStatus[]>([]);
  const [generationStep, setGenerationStep] = useState(0);
  const [generationStart, setGenerationStart] = useState<number | null>(null);
  const [requestError, setRequestError] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([listRequests(), listSources(), getAuditLog()])
      .then(([nextRequests, nextSources, nextAudit]) => {
        if (!active) return;
        setRequests(nextRequests);
        setSources(nextSources);
        setAudit(nextAudit);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setRequestError(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== "Generation Progress") return;
    setGenerationStep(0);
    const start = Date.now();
    setGenerationStart(start);
    const interval = globalThis.setInterval(() => {
      setGenerationStep((current) => {
        if (current >= 4) {
          globalThis.clearInterval(interval);
          globalThis.setTimeout(() => setScreen("Review Workspace"), 600);
          return 4;
        }
        return current + 1;
      });
    }, 800);
    return () => globalThis.clearInterval(interval);
  }, [screen]);

  const filteredRequests = useMemo(
    () =>
      requests.filter((request) => {
        const matchesQuery = `${request.topic} ${request.persona} ${request.author} ${request.id}`
          .toLowerCase()
          .includes(query.toLowerCase());
        const matchesStatus = activeFilters.length === 0 || activeFilters.includes(request.status);
        return matchesQuery && matchesStatus;
      }),
    [requests, query, activeFilters],
  );

  const go = (next: Screen) => {
    setScreen(next);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setQuery("");
  };
  const openRequest = (id: string) => {
    setSelectedId(id);
    go("Review Workspace");
  };
  const updateRequest = (updated: ContentRequest | undefined) => {
    if (updated)
      setRequests((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    void getAuditLog().then(setAudit);
  };
  const createAndReview = (request: ContentRequest) => {
    setRequests((current) => [request, ...current]);
    setSelectedId(request.id);
    void getAuditLog().then(setAudit);
    setScreen("Generation Progress");
  };
  const toggleFilter = (status: RequestStatus) =>
    setActiveFilters((current) =>
      current.includes(status) ? current.filter((item) => item !== status) : [...current, status],
    );
  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    try {
      const added = await Promise.all(
        files.map((file) =>
          uploadSource({ name: file.name, size: file.size } satisfies SourceUploadInput),
        ),
      );
      setSources((current) => [...added, ...current]);
      toast.success(`${added.length}added.length === 1 ? "" : "s"} added to the queue.`);
      void getAuditLog().then(setAudit);
    } catch {
      toast.error("The source couldn't be added. Please try again.");
    }
    event.target.value = "";
  };

  if (!entered)
    return <LoginScreen role={role} setRole={setRole} onEnter={() => setEntered(true)} />;

  const activeNav =
    screen === "Review Workspace" || screen === "Generation Progress" ? "Dashboard" : screen;
  const canSeeSettings = canManageSettings(role);
  const visibleNav = navItems.filter(
    (item) =>
      (item.name !== "Settings" || canSeeSettings) &&
      (item.name !== "Knowledge Base" ||
        canManageKnowledge(role) ||
        role === "Editor" ||
        role === "Administrator") &&
      (item.name !== "Voice & Guardrails" || role !== "Approver"),
  );

  return (
    <div className="studio-app">
      {mobileMenuOpen && (
        <button
          aria-label="Close menu"
          className="mobile-scrim"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`studio-sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <button
          className="brand-lockup"
          onClick={() => go("Dashboard")}
          aria-label="Content Producer Studio dashboard"
        >
          <span className="brand-mark">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-full w-full rounded-[inherit] object-contain"
            />
          </span>
          <span className="brand-words">
            <span>Content Producer</span>
            <span>STUDIO</span>
          </span>
        </button>
        <div className="workspace-brand">
          <img src={workspaceBrand.logo} alt={workspaceBrand.name} className="h-7 w-auto" />
          <p className="workspace-tagline truncate text-[10px]">{workspaceBrand.tagline}</p>
        </div>
        <div className="sidebar-nav">
          {[...new Set(visibleNav.map((item) => item.group))].map((group) => (
            <div key={group} className="nav-group">
              <p className="nav-group-title">{group}</p>
              {visibleNav
                .filter((item) => item.group === group)
                .map((item) => (
                  <button
                    key={item.name}
                    className={`sidebar-link ${activeNav === item.name ? "sidebar-link-active" : ""}`}
                    onClick={() => go(item.name)}
                  >
                    <item.icon className="size-[17px]" />
                    <span>{item.name}</span>
                    {item.name === "New Request" && (
                      <span className="nav-plus">
                        <Plus className="size-3" />
                      </span>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="modnexus-credit">
            <span>Powered by</span>
            <img src="/modnexus-logo.png" alt="ModNexus" />
          </div>
        </div>
      </aside>

      <main className="studio-main">
        <header className="studio-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu />
            </Button>
            <div className="breadcrumbs">
              <span>Workspace</span>
              <span className="breadcrumb-slash">/</span>
              <span className="breadcrumb-current">
                {screen === "Review Workspace"
                  ? "Review workspace"
                  : screen === "Generation Progress"
                    ? "Generating content"
                    : screen}
              </span>
            </div>
          </div>
          <div className="topbar-actions">
            <div className={`topbar-search ${searchOpen ? "search-open" : ""}`}>
              <Search className="size-4 text-muted-foreground" />
              <input
                aria-label="Search workspace"
                placeholder="Search anything…"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setSearchOpen(false);
                    setQuery("");
                  }
                }}
              />
              {query && (
                <button aria-label="Clear search" onClick={() => setQuery("")}>
                  <X className="size-3" />
                </button>
              )}
              <kbd>⌘ K</kbd>
            </div>
            <div className="relative" ref={notificationsRef}>
              <Button
                variant="ghost"
                size="icon"
                className="topbar-icon"
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setUserOpen(false);
                }}
              >
                <Bell />
                <span className="notification-dot" />
              </Button>
              {notificationsOpen && (
                <div className="header-popover notification-popover">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Notifications</p>
                    <button
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    You’re all caught up. New review activity will appear here.
                  </p>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="text-xs font-medium">Reminder</p>
                    <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                      Review CG-2048 before sharing any draft.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="relative" ref={userRef}>
              <button
                className="profile-trigger"
                onClick={() => {
                  setUserOpen(!userOpen);
                  setNotificationsOpen(false);
                }}
              >
                <Avatar className="size-8">
                  <AvatarFallback>{roleDetails[role].initials}</AvatarFallback>
                </Avatar>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-medium">{roleDetails[role].name}</span>
                  <span className="block text-[10px] text-muted-foreground">{role}</span>
                </span>
                <ChevronDown className="size-3 text-muted-foreground" />
              </button>
              {userOpen && (
                <div className="header-popover user-popover">
                  <p className="text-xs font-semibold">Switch role</p>
                  {(["Editor", "Approver", "Knowledge Admin", "Administrator"] as UserRole[]).map(
                    (item) => (
                      <button
                        key={item}
                        className={`role-option ${role === item ? "role-option-active" : ""}`}
                        onClick={() => {
                          setRole(item);
                          setUserOpen(false);
                          toast.success(`Switched to ${item} role.`);
                        }}
                      >
                        {item}
                        {role === item && <Check className="size-3.5" />}
                      </button>
                    ),
                  )}
                  <div className="mt-2 border-t border-border pt-2">
                    <button
                      className="role-option w-full"
                      onClick={() => {
                        setEntered(false);
                        setUserOpen(false);
                      }}
                    >
                      <LogOut className="size-3.5" />
                      Exit workspace
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="studio-content">
          {screen === "Dashboard" && (
            <DashboardScreen
              requests={requests}
              filteredRequests={filteredRequests}
              loading={loading}
              error={requestError}
              query={query}
              setQuery={setQuery}
              onNew={() => go("New Request")}
              onOpen={openRequest}
              onRetry={() => {
                setRequestError(false);
                setLoading(true);
                void listRequests()
                  .then((rows) => {
                    setRequests(rows);
                    setLoading(false);
                  })
                  .catch(() => {
                    setLoading(false);
                    setRequestError(true);
                  });
              }}
            />
          )}
          {screen === "New Request" && (
            <RequestComposer author={roleUsers[role].name} onCreated={createAndReview} />
          )}
          {screen === "Review Workspace" && (
            <ReviewWorkspace
              requestId={selectedId}
              role={role}
              onUpdate={updateRequest}
              onBack={() => go("Dashboard")}
            />
          )}
          {screen === "Generation Progress" && (
            <GenerationScreen step={generationStep} start={generationStart} />
          )}
          {screen === "Competitor Analysis" && <CompetitorAnalysis />}
          {screen === "Content Library" && (
            <LibraryScreen
              requests={filteredRequests}
              loading={loading}
              query={query}
              setQuery={setQuery}
              filters={activeFilters}
              toggleFilter={toggleFilter}
              onOpen={openRequest}
              onNew={() => go("New Request")}
            />
          )}
          {screen === "Knowledge Base" && (
            <KnowledgeScreen
              sources={sources}
              canManage={canManageKnowledge(role)}
              userName={roleUsers[role].name}
              onFiles={handleFiles}
            />
          )}
          {screen === "Voice & Guardrails" && <VoiceScreen role={role} />}
          {screen === "MXAI" && <MxaiPage />}
          {screen === "Audit Log" && <AuditScreen entries={audit} loading={loading} />}
          {screen === "Settings" && (
            <SettingsScreen role={role} onRole={setRole} onExit={() => setEntered(false)} />
          )}
          <footer className="studio-footer">
            <span>For internal review only</span>
            <span>
              Powered by <strong>ModNexus</strong>
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function LoginScreen({
  role,
  setRole,
  onEnter,
}: {
  role: UserRole;
  setRole: (role: UserRole) => void;
  onEnter: () => void;
}) {
  return (
    <main className="login-screen">
      <div className="login-left">
        <div className="login-brand">
          <span className="brand-mark">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-full w-full rounded-[inherit] object-contain"
            />
          </span>
          <span className="brand-words">
            <span>Content Producer</span>
            <span>STUDIO</span>
          </span>
        </div>
        <div className="login-main">
          <div className="login-kicker">
            <span /> INTERNAL CONTENT WORKSPACE
          </div>
          <h1>
            Good content
            <br />
            starts with <span>good thinking.</span>
          </h1>
          <p>
            Thoughtful, evidence-backed content for the people shaping what insurance becomes next.
          </p>
          <div className="login-proof">
            <div className="proof-avatars">
              <span>MC</span>
              <span>JL</span>
              <span>AR</span>
            </div>
            <p>Built for the ModNexus marketing team</p>
          </div>
        </div>
        <p className="login-footer">Powered by ModNexus</p>
      </div>
      <div className="login-right">
        <div className="login-card">
          <div className="login-card-icon">
            <LockKeyhole className="size-5" />
          </div>
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Enter your workspace</h2>
          <p className="login-card-copy">Choose your role to continue.</p>
          <label className="mt-7 grid gap-2 text-sm font-medium" htmlFor="login-role">
            Role
            <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
              <SelectTrigger id="login-role" className="mt-1 h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Editor", "Approver", "Knowledge Admin", "Administrator"] as UserRole[]).map(
                  (item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </label>
          <Button className="mt-5 h-11 w-full" onClick={onEnter}>
            Enter workspace <ArrowRight />
          </Button>
          <div className="login-divider">
            <span>MODNEXUS WORKSPACE</span>
          </div>
          <div className="login-status">
            <span className="network-dot" />
            <span>Local workspace · no data leaves your network</span>
          </div>
        </div>
        <div className="login-legal">
          © 2026 ModNexus <span>·</span> Internal use only
        </div>
      </div>
    </main>
  );
}

function DashboardScreen({
  requests,
  filteredRequests,
  loading,
  error,
  query,
  setQuery,
  onNew,
  onOpen,
  onRetry,
}: {
  requests: ContentRequest[];
  filteredRequests: ContentRequest[];
  loading: boolean;
  error: boolean;
  query: string;
  setQuery: (value: string) => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onRetry: () => void;
}) {
  const awaiting = requests.filter((item) => item.status === "In Review").length;
  const approved = requests.filter((item) => item.status === "Approved").length;
  return (
    <div>
      <PageTitle
        eyebrow={new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        title="Welcome back"
        description="Here’s a clear view of what’s moving through your content studio."
        action={
          <Button onClick={onNew}>
            <Plus />
            New request
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Awaiting review"
          value={String(awaiting).padStart(2, "0")}
          note="Across the team"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Approved this month"
          value={String(approved).padStart(2, "0")}
          note="Ready for your channels"
          icon={FileCheck2}
          tone="green"
        />
        <StatCard
          label="Average guardrail score"
          value="89%"
          note="Across current drafts"
          icon={ShieldCheck}
          tone="blue"
        />
        <StatCard
          label="Knowledge sources"
          value="08"
          note="Indexed and ready to use"
          icon={BookOpen}
          tone="navy"
        />
      </div>
      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Recent requests</h2>
            <p>Your latest content, grouped by format.</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toast.info("You’re viewing all requests on this dashboard.")}
          >
            View all <ArrowRight />
          </Button>
        </div>
        {error ? (
          <div className="rounded-md border border-border">
            <EmptyState
              title="Couldn't load requests"
              description="Your workspace had a brief hiccup. Your local data is safe."
              compact
            />
            <div className="pb-6 text-center">
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </div>
          </div>
        ) : loading ? (
          <div className="rounded-md border border-border bg-card">
            <div className="space-y-4 p-6">
              {[1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-md border border-border bg-card">
            <EmptyState
              title="No matching requests"
              description={
                query
                  ? "Try another topic, persona or request ID."
                  : "Start with a brief to create your first piece of content."
              }
              action={query ? undefined : onNew}
              compact
            />
          </div>
        ) : (
          <GroupedRequests requests={filteredRequests} onOpen={onOpen} />
        )}
      </section>
      <div className="dashboard-bottom-grid">
        <section className="quick-start">
          <div className="quick-start-icon">
            <Sparkles className="size-5" />
          </div>
          <div className="flex flex-1 flex-col justify-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              READY WHEN YOU ARE
            </p>
            <h2>Have a story to tell?</h2>
            <p>Turn an idea into a thoughtful, evidence-backed draft.</p>
          </div>
          <Button variant="outline" onClick={onNew}>
            Start a request <ArrowRight />
          </Button>
        </section>
        <section className="approval-note">
          <div className="approval-note-icon">
            <ShieldCheck className="size-5" />
          </div>
          <h3>Trust, built into every draft.</h3>
          <p>
            Every claim is checked against your knowledge base. Every draft waits for human review.
          </p>
          <button onClick={() => toast.info("Every draft is checked against your guardrails.")}>
            Explore guardrails <ArrowRight />
          </button>
        </section>
      </div>
    </div>
  );
}

/** Dashboard list: one collapsible section per content format. */
function GroupedRequests({
  requests,
  onOpen,
}: {
  requests: ContentRequest[];
  onOpen: (id: string) => void;
}) {
  const groups = useMemo(() => groupByFormat(requests), [requests]);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const toggle = (format: string) =>
    setCollapsed((current) =>
      current.includes(format) ? current.filter((item) => item !== format) : [...current, format],
    );

  return (
    <div className="request-groups">
      {groups.map((group) => {
        const isCollapsed = collapsed.includes(group.format);
        const panelId = `request-group-${group.format.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
        return (
          <section key={group.format} className="request-group" aria-label={group.format}>
            <button
              type="button"
              className="request-group-header"
              aria-expanded={!isCollapsed}
              aria-controls={panelId}
              onClick={() => toggle(group.format)}
            >
              <ChevronDown
                className={`size-4 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
              />
              <span>{group.format}</span>
              <Badge variant="secondary">{group.requests.length}</Badge>
            </button>
            {!isCollapsed && (
              <div id={panelId}>
                <RequestTable requests={group.requests} onOpen={onOpen} hideFormat />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function RequestTable({
  requests,
  onOpen,
  hideFormat = false,
}: {
  requests: ContentRequest[];
  onOpen: (id: string) => void;
  hideFormat?: boolean;
}) {
  return (
    <div className="request-table-wrap">
      <table className={`request-table ${hideFormat ? "request-table-grouped" : ""}`}>
        {hideFormat && (
          <colgroup>
            <col style={{ width: "36%" }} />
            <col style={{ width: "17%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "8%" }} />
          </colgroup>
        )}
        <thead>
          <tr>
            <th>REQUEST</th>
            {!hideFormat && <th>FORMAT</th>}
            <th>PERSONA</th>
            <th>STATUS</th>
            <th>SCORE</th>
            <th>UPDATED</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr
              key={request.id}
              onClick={() => onOpen(request.id)}
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter") onOpen(request.id);
              }}
            >
              <td>
                <div className="flex items-center gap-3">
                  <div className="request-icon">
                    <FileText className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="request-table-title">{request.topic}</span>
                    <span className="request-table-sub">
                      {request.id} <span>·</span> {request.author}
                    </span>
                  </div>
                </div>
              </td>
              {!hideFormat && (
                <td>
                  <span className="table-secondary">{request.format}</span>
                </td>
              )}
              <td>
                <span className="persona-pill">{request.persona}</span>
              </td>
              <td>
                <StatusBadge status={request.status} />
              </td>
              <td>
                <span className={`score-value ${request.score < 85 ? "score-warning" : ""}`}>
                  <span />
                  {request.score}
                </span>
              </td>
              <td>
                <span className="table-secondary">{request.updatedAt}</span>
              </td>
              <td>
                <button
                  className="row-open"
                  aria-label={`Open ${request.id}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(request.id);
                  }}
                >
                  <ArrowRight className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GenerationScreen({ step, start }: { step: number; start: number | null }) {
  const stages = [
    "Brief intake",
    "Knowledge retrieval",
    "Voice & structure templating",
    "AI drafting",
    "Guardrail checks",
  ];
  const elapsed = start ? Math.max(0, Math.floor((Date.now() - start) / 1000)) : 0;
  return (
    <div className="generation-screen">
      <div className="generation-orbit">
        <span />
        <span />
        <span />
        <Sparkles className="size-7" />
      </div>
      <p className="eyebrow">YOUR DRAFT IS TAKING SHAPE</p>
      <h1>Good thinking takes a moment.</h1>
      <p className="generation-copy">We’re moving your brief through the studio’s review stages.</p>
      <div className="generation-card">
        <div className="generation-card-head">
          <div>
            <h2>Content workflow</h2>
            <p>Generation · {elapsed}s elapsed</p>
          </div>
          <Badge variant="outline" className="status-pill status-generating">
            In progress
          </Badge>
        </div>
        <div className="generation-steps">
          {stages.map((stage, index) => {
            const completed = index < step;
            const current = index === step;
            return (
              <div key={stage} className="generation-step">
                <div
                  className={`step-indicator ${completed ? "step-complete" : current ? "step-current" : ""}`}
                >
                  {completed ? <Check className="size-3.5" /> : current ? <span /> : index + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${current || completed ? "font-medium text-foreground" : "text-muted-foreground"}`}
                  >
                    {stage}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {completed
                      ? "Complete"
                      : current
                        ? "Checking against your knowledge base…"
                        : "Waiting"}
                  </p>
                </div>
                {current && <span className="loading-pulse" />}
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" /> Nothing is published without human approval.
      </p>
    </div>
  );
}

type SortKey = "topic" | "format" | "author" | "status" | "updated";

function LibraryScreen({
  requests,
  loading,
  query,
  setQuery,
  filters,
  toggleFilter,
  onOpen,
  onNew,
}: {
  requests: ContentRequest[];
  loading: boolean;
  query: string;
  setQuery: (value: string) => void;
  filters: RequestStatus[];
  toggleFilter: (status: RequestStatus) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [format, setFormat] = useState("all");
  const [author, setAuthor] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  useDismissable(filterRef, showFilters, () => setShowFilters(false));
  const authors = useMemo(
    () => [...new Set(requests.map((item) => item.author))].sort(),
    [requests],
  );
  const rows = useMemo(() => {
    const order = new Map(requests.map((item, index) => [item.id, index]));
    const visible = requests.filter(
      (item) =>
        (format === "all" || item.format === format) &&
        (author === "all" || item.author === author),
    );
    if (!sort) return visible;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...visible].sort((a, b) => {
      // The list is stored newest first, so "oldest first" is the reverse of the stored order.
      const compared =
        sort.key === "updated"
          ? (order.get(b.id) ?? 0) - (order.get(a.id) ?? 0)
          : String(a[sort.key]).localeCompare(String(b[sort.key]));
      return compared * dir;
    });
  }, [requests, format, author, sort]);
  const toggleSort = (key: SortKey) =>
    setSort((current) =>
      current?.key !== key
        ? { key, dir: "asc" }
        : current.dir === "asc"
          ? { key, dir: "desc" }
          : null,
    );
  const sortHeader = (label: string, key: SortKey) => (
    <th aria-sort={sort?.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort-button" onClick={() => toggleSort(key)}>
        {label}
        {sort?.key === key ? (
          sort.dir === "asc" ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          )
        ) : (
          <ArrowUpDown className="size-3 opacity-50" />
        )}
      </button>
    </th>
  );
  const toggleSelected = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  const exportSelected = () => {
    if (!selected.length) {
      toast.info("Select one or more drafts to export.");
      return;
    }
    toast.success(
      `${selected.length} draft${selected.length === 1 ? "" : "s"} prepared for export.`,
    );
    setSelected([]);
  };
  return (
    <div>
      <PageTitle
        eyebrow="Your content"
        title="Content library"
        description="Find a request, follow its review status and export a draft when it’s ready."
        action={
          <Button onClick={onNew}>
            <Plus />
            New request
          </Button>
        }
      />
      <div className="library-toolbar">
        <div className="library-search">
          <Search className="size-4 text-muted-foreground" />
          <Input
            aria-label="Search content library"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by topic, persona or author"
          />
        </div>
        <Select value={format} onValueChange={setFormat}>
          <SelectTrigger className="w-[190px]" aria-label="Filter by format">
            <SelectValue placeholder="All formats" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All formats</SelectItem>
            {["Long-form article", "LinkedIn post", "Video script"].map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={author} onValueChange={setAuthor}>
          <SelectTrigger className="w-[170px]" aria-label="Filter by author">
            <SelectValue placeholder="All authors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All authors</SelectItem>
            {authors.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="filter-wrap" ref={filterRef}>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter />
            Status{filters.length > 0 && <span className="filter-count">{filters.length}</span>}
          </Button>
          {showFilters && (
            <div className="filter-drawer">
              <span className="text-xs font-medium">Filter by status</span>
              {statuses.map((status) => (
                <label key={status} className="filter-check">
                  <Checkbox
                    checked={filters.includes(status)}
                    onCheckedChange={() => toggleFilter(status)}
                  />
                  {status}
                </label>
              ))}
              {filters.length > 0 && (
                <button
                  className="clear-filters"
                  onClick={() =>
                    statuses.forEach((item) => filters.includes(item) && toggleFilter(item))
                  }
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
        <Button variant="outline" onClick={exportSelected}>
          <ArrowDownToLine />
          Export{selected.length > 0 && ` (${selected.length})`}
        </Button>
      </div>
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : rows.length ? (
        <div className="library-table">
          <table className="request-table">
            <thead>
              <tr>
                <th>
                  <Checkbox
                    aria-label="Select visible drafts"
                    checked={rows.length > 0 && rows.every((item) => selected.includes(item.id))}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? rows.map((item) => item.id) : [])
                    }
                  />
                </th>
                {sortHeader("CONTENT", "topic")}
                {sortHeader("FORMAT", "format")}
                {sortHeader("AUTHOR", "author")}
                <th>PERSONA</th>
                {sortHeader("STATUS", "status")}
                {sortHeader("UPDATED", "updated")}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Checkbox
                      aria-label={`Select ${item.id}`}
                      checked={selected.includes(item.id)}
                      onCheckedChange={() => toggleSelected(item.id)}
                    />
                  </td>
                  <td>
                    <button className="library-title-cell" onClick={() => onOpen(item.id)}>
                      <span>{item.topic}</span>
                      <small>{item.id}</small>
                    </button>
                  </td>
                  <td>{item.format}</td>
                  <td>{item.author}</td>
                  <td>
                    <span className="persona-pill">{item.persona}</span>
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{item.updatedAt}</td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Open ${item.id}`}
                      onClick={() => onOpen(item.id)}
                    >
                      <ArrowRight />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-page">
          <EmptyState
            title="No drafts found"
            description="Try a different search or clear the status filters."
            action={query || filters.length > 0 ? undefined : onNew}
          />
        </div>
      )}
    </div>
  );
}

function KnowledgeScreen({
  sources,
  canManage,
  userName,
  onFiles,
}: {
  sources: EvidenceSource[];
  canManage: boolean;
  userName: string;
  onFiles: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const [selectedSource, setSelectedSource] = useState<EvidenceSource | null>(null);
  const collections = [
    "Founder knowledge",
    "Platform docs",
    "Published content",
    "Domain reference",
    "Market context",
    "Brand rules",
  ];
  const statusTone = (status: string) =>
    status === "Indexed"
      ? "source-status-indexed"
      : status === "Failed"
        ? "source-status-failed"
        : status === "Processing"
          ? "source-status-processing"
          : "source-status-queued";
  return (
    <div>
      <PageTitle
        eyebrow="Grounded in your knowledge"
        title="Knowledge base"
        description="Source material for better-grounded content."
        action={
          canManage ? (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
              <Upload className="size-4" />
              Add sources
              <input
                type="file"
                className="sr-only"
                multiple
                accept=".pdf,.doc,.docx,.md,.txt,.csv"
                onChange={onFiles}
              />
            </label>
          ) : undefined
        }
      />
      <div className="collection-grid">
        {collections.map((name, index) => {
          const count = sources.filter((source) => source.collection === name).length;
          const icons = [Users, FileText, Library, BookOpen, SlidersHorizontal, ShieldCheck];
          const Icon = icons[index] ?? BookOpen;
          return (
            <div key={name} className="collection-card">
              <span className={`collection-icon collection-icon-${index}`}>
                <Icon className="size-[18px]" />
              </span>
              <div>
                <p className="text-sm font-medium">{name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {count} source{count === 1 ? "" : "s"}
                </p>
              </div>
              <ArrowRight className="ml-auto size-4 text-muted-foreground" />
            </div>
          );
        })}
      </div>
      <ConflictsSection sources={sources} canManage={canManage} userName={userName} />
      <div className="knowledge-toolbar">
        <div>
          <h2>All sources</h2>
          <p>{sources.length} documents in your workspace</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => toast.info("Sorting and filtering will be added soon.")}
        >
          <SlidersHorizontal />
          Sort & filter
        </Button>
      </div>
      <div className="source-table">
        <table className="request-table">
          <thead>
            <tr>
              <th>DOCUMENT</th>
              <th>COLLECTION</th>
              <th>STATUS</th>
              <th>CHUNKS</th>
              <th>UPDATED</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.id}>
                <td>
                  <button onClick={() => setSelectedSource(source)} className="source-title">
                    <span className="source-file-icon">
                      <FileText className="size-4" />
                    </span>
                    <span>
                      <strong>{source.title}</strong>
                      <small>{source.id}</small>
                    </span>
                  </button>
                </td>
                <td>
                  <span className="table-secondary">{source.collection}</span>
                </td>
                <td>
                  <span className={`source-status ${statusTone(source.status)}`}>
                    <span />
                    {source.status}
                  </span>
                </td>
                <td>{source.chunks || "—"}</td>
                <td>{source.updatedAt}</td>
                <td>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`View ${source.title}`}
                    onClick={() => setSelectedSource(source)}
                  >
                    <MoreHorizontal />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canManage && (
        <label className="upload-drop">
          <Upload className="size-5 text-primary" />
          <span className="text-sm font-medium">Add a source to the local queue</span>
          <span className="text-xs text-muted-foreground">PDF, DOCX, MD, TXT or CSV</span>
          <input type="file" className="sr-only" multiple onChange={onFiles} />
        </label>
      )}
      {selectedSource && (
        <SourceDrawer source={selectedSource} onClose={() => setSelectedSource(null)} />
      )}
    </div>
  );
}

function SourceDrawer({ source, onClose }: { source: EvidenceSource; onClose: () => void }) {
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="source-drawer" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div className="source-file-icon source-file-icon-large">
            <FileText className="size-5" />
          </div>
          <Button variant="ghost" size="icon" aria-label="Close source details" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-primary">
          Source details
        </p>
        <h2 className="mt-2 text-xl font-semibold leading-7">{source.title}</h2>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Badge variant="outline">{source.collection}</Badge>
          <span
            className={`source-status ${source.status === "Indexed" ? "source-status-indexed" : "source-status-queued"}`}
          >
            <span />
            {source.status}
          </span>
        </div>
        <div className="mt-7 space-y-5 border-t border-border pt-5">
          <ReviewDetail label="Document ID" value={source.id} />
          <ReviewDetail label="Indexed chunks" value={String(source.chunks)} />
          <ReviewDetail label="Last updated" value={source.updatedAt} />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Passage</p>
            <p className="mt-2 rounded-md bg-muted p-4 text-sm leading-6 text-foreground">
              “{source.passage}”
            </p>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Verify this passage against the original document.
          </p>
        </div>
      </aside>
    </div>
  );
}

function ReviewDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

const thresholdInfo = [
  {
    name: "Claim grounding",
    value: "90%",
    description: "Checks that every factual or numeric claim matches an approved evidence source.",
    rule: "At least 90% of claims must be backed by a source. Below that, a reviewer must look at the draft.",
    example:
      "“Teams may reduce processing time by 40%” fails unless an approved source supports the 40% figure.",
  },
  {
    name: "Originality",
    value: "85%",
    description:
      "Measures how different the draft is from existing published content, including competitors.",
    rule: "The score must be 85% or higher. Lower scores point to copied or too-similar passages.",
    example: "A paragraph that closely mirrors a competitor's blog post lowers the score.",
  },
  {
    name: "Compliance",
    value: "100%",
    description: "Checks required disclaimers and banned claims, such as guarantees.",
    rule: "The score must be 100%. Any compliance finding blocks approval until it is fixed.",
    example: "“Guaranteed results” breaks the rule and has to be reworded.",
  },
];

function VoiceScreen({ role }: { role: UserRole }) {
  const [tone, setTone] = useState([72, 46, 82, 66]);
  const [terms, setTerms] = useState([
    "workflow automation",
    "decision support",
    "policy lifecycle",
    "program business",
  ]);
  const [banned, setBanned] = useState([
    "revolutionary",
    "guaranteed results",
    "fully autonomous underwriting",
  ]);
  const [newTerm, setNewTerm] = useState("");
  const [addingBanned, setAddingBanned] = useState(false);
  const [openThresholds, setOpenThresholds] = useState<string[]>([]);
  const newTermRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);
  const editable = role === "Administrator" || role === "Knowledge Admin";
  const validateBanned = (phrase: string) => {
    if (!phrase) return "Enter a phrase to avoid.";
    const key = phrase.toLowerCase();
    if (banned.some((item) => item.toLowerCase() === key))
      return "That phrase is already in your words to avoid.";
    if (terms.some((item) => item.toLowerCase() === key))
      return "That phrase is in your approved terminology. Remove it there first.";
    return null;
  };
  const add = (list: string[], setter: (next: string[]) => void, value: string) => {
    const next = value.trim();
    if (!next) return;
    setter([...list, next]);
    setNewTerm("");
  };
  return (
    <div>
      <PageTitle
        eyebrow="How we sound"
        title="Voice & guardrails"
        description="A shared rubric keeps content clear, credible and grounded in the way your team speaks."
        action={
          editable ? (
            <Button
              onClick={() => {
                setSaved(true);
                toast.success("Voice settings saved.");
                globalThis.setTimeout(() => setSaved(false), 2000);
              }}
            >
              {saved ? <Check /> : null}
              {saved ? "Saved" : "Save changes"}
            </Button>
          ) : undefined
        }
      />
      <div className="voice-layout">
        <section className="voice-section">
          <div className="voice-heading">
            <div className="collection-icon collection-icon-0">
              <SlidersHorizontal className="size-[18px]" />
            </div>
            <div>
              <h2>Voice rubric</h2>
              <p>Adjust the balance of each voice quality.</p>
            </div>
          </div>
          <div className="tone-list">
            {[
              {
                name: "Clear & direct",
                detail: "Lead with the idea. Use plain language.",
                low: "Conversational",
                high: "Formal",
              },
              {
                name: "Warm & human",
                detail: "Thoughtful and helpful, never salesy.",
                low: "Reserved",
                high: "Approachable",
              },
              {
                name: "Expert & grounded",
                detail: "Confident, with evidence and context.",
                low: "Accessible",
                high: "Technical",
              },
              {
                name: "Forward-looking",
                detail: "Practical perspective without hype.",
                low: "Measured",
                high: "Visionary",
              },
            ].map((item, index) => (
              <div className="tone-row" key={item.name}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                  <span className="tone-value">{tone[index]}%</span>
                </div>
                <input
                  disabled={!editable}
                  aria-label={`${item.name} tone`}
                  type="range"
                  min="0"
                  max="100"
                  value={tone[index]}
                  onChange={(event) =>
                    setTone(
                      tone.map((value, i) => (i === index ? Number(event.target.value) : value)),
                    )
                  }
                  className="tone-slider"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>{item.low}</span>
                  <span>{item.high}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="voice-preview">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Sparkles className="size-4 text-primary" /> Voice in practice
            </div>
            <p className="mt-3 text-sm leading-6">
              “A thoughtful first step is to map one policy journey, understand where teams need
              context and choose a focused workflow to improve.”
            </p>
            <span>Illustration of the tone</span>
          </div>
        </section>
        <section className="voice-section">
          <div className="voice-heading">
            <div className="collection-icon collection-icon-5">
              <ShieldCheck className="size-[18px]" />
            </div>
            <div>
              <h2>Terminology</h2>
              <p>Words that help keep our language consistent.</p>
            </div>
          </div>
          <div className="terms-group">
            <div className="terms-heading">
              <span>Approved terminology</span>
              <div className="flex items-center gap-2">
                {editable && (
                  <Button variant="outline" size="sm" onClick={() => newTermRef.current?.focus()}>
                    Manage terminology
                  </Button>
                )}
                <Badge variant="secondary">{terms.length}</Badge>
              </div>
            </div>
            <div className="terms-list">
              {terms.map((term) => (
                <span className="term-tag term-approved" key={term}>
                  {term}
                  {editable && (
                    <button
                      aria-label={`Remove ${term}`}
                      onClick={() => setTerms(terms.filter((item) => item !== term))}
                    >
                      <X />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {editable && (
              <form
                className="add-term-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  add(terms, setTerms, newTerm);
                }}
              >
                <Input
                  ref={newTermRef}
                  value={newTerm}
                  onChange={(event) => setNewTerm(event.target.value)}
                  placeholder="Add approved terminology"
                  aria-label="Add approved terminology"
                />
                <Button type="submit" size="icon" variant="outline" aria-label="Add terminology">
                  <Plus />
                </Button>
              </form>
            )}
          </div>
          <div className="terms-group">
            <div className="terms-heading">
              <span>Words to avoid</span>
              <div className="flex items-center gap-2">
                {editable && (
                  <Button variant="outline" size="sm" onClick={() => setAddingBanned(true)}>
                    Add phrase to avoid
                  </Button>
                )}
                <Badge variant="secondary">{banned.length}</Badge>
              </div>
            </div>
            <div className="terms-list">
              {banned.map((term) => (
                <span className="term-tag term-banned" key={term}>
                  {term}
                  {editable && (
                    <button
                      aria-label={`Remove ${term}`}
                      onClick={() => setBanned(banned.filter((item) => item !== term))}
                    >
                      <X />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {editable && addingBanned && (
              <PhraseInput
                label="Phrase to avoid"
                placeholder="Type a phrase to avoid, e.g. industry-leading"
                validate={validateBanned}
                onCancel={() => setAddingBanned(false)}
                onAdd={(phrase) => {
                  setBanned((current) => [...current, phrase]);
                  setAddingBanned(false);
                  toast.success(`Added “${phrase}” to words to avoid.`);
                }}
              />
            )}
          </div>
          <div className="threshold-group">
            <div className="terms-heading">
              <div>
                <span>Guardrail thresholds</span>
                <p>Scores below the threshold need reviewer attention.</p>
              </div>
            </div>
            {thresholdInfo.map((item) => {
              const open = openThresholds.includes(item.name);
              const panelId = `threshold-${item.name.toLowerCase().replace(/\s+/g, "-")}`;
              return (
                <div key={item.name} className="threshold-item">
                  <button
                    type="button"
                    className="threshold-row"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() =>
                      setOpenThresholds((current) =>
                        current.includes(item.name)
                          ? current.filter((name) => name !== item.name)
                          : [...current, item.name],
                      )
                    }
                  >
                    <span>{item.name}</span>
                    <span className="threshold-value">
                      {item.value}
                      <ChevronDown
                        className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {open && (
                    <dl id={panelId} className="threshold-detail">
                      <dt>What it checks</dt>
                      <dd>{item.description}</dd>
                      <dt>Threshold</dt>
                      <dd>{item.rule}</dd>
                      <dt>Example</dt>
                      <dd>{item.example}</dd>
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
          {!editable && (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              View-only for the {role} role. Knowledge admins can edit this rubric.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function AuditScreen({ entries, loading }: { entries: AuditEntry[]; loading: boolean }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const filtered = entries.filter(
    (entry) =>
      (filter === "all" || entry.action.toLowerCase().includes(filter)) &&
      `${entry.user} ${entry.item} ${entry.action}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div>
      <PageTitle
        eyebrow="A clear record"
        title="Audit log"
        description="A timeline of reviews, approvals and knowledge changes in this workspace."
      />
      <div className="library-toolbar">
        <div className="library-search">
          <Search className="size-4 text-muted-foreground" />
          <Input
            aria-label="Search audit log"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search people, actions or items"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[185px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All activity</SelectItem>
            <SelectItem value="approved">Approvals</SelectItem>
            <SelectItem value="request">Requests</SelectItem>
            <SelectItem value="source">Knowledge changes</SelectItem>
            <SelectItem value="export">Exports</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton className="h-16 w-full" key={item} />
          ))}
        </div>
      ) : (
        <div className="audit-list">
          {filtered.map((entry, index) => (
            <div key={entry.id} className="audit-row">
              <div className="audit-timeline">
                <span className={index === 0 ? "audit-dot audit-dot-current" : "audit-dot"} />
                {index < filtered.length - 1 && <span className="audit-line" />}
              </div>
              <div className="audit-icon">
                <ActivityIcon action={entry.action} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{entry.user}</strong>
                  <span>{entry.action.toLowerCase()}</span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{entry.item}</p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{entry.timestamp}</span>
            </div>
          ))}
          {filtered.length === 0 && (
            <EmptyState
              title="No matching activity"
              description="Try a different search or activity type."
              compact
            />
          )}
        </div>
      )}
      <p className="mt-5 text-xs text-muted-foreground">Activity recorded in this workspace</p>
    </div>
  );
}

function ActivityIcon({ action }: { action: string }) {
  return action.toLowerCase().includes("approv") ? (
    <Check className="size-4" />
  ) : action.toLowerCase().includes("source") || action.toLowerCase().includes("index") ? (
    <BookOpen className="size-4" />
  ) : action.toLowerCase().includes("export") ? (
    <ArrowDownToLine className="size-4" />
  ) : (
    <FileText className="size-4" />
  );
}

function SettingsScreen({
  role,
  onRole,
  onExit,
}: {
  role: UserRole;
  onRole: (role: UserRole) => void;
  onExit: () => void;
}) {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [reviewNotifications, setReviewNotifications] = useState(true);
  return (
    <div>
      <PageTitle
        eyebrow="Workspace preferences"
        title="Settings"
        description="Manage your profile, explore available roles and review local workspace preferences."
      />
      <div className="settings-grid">
        <section className="settings-section">
          <div className="settings-section-head">
            <Avatar className="size-12">
              <AvatarFallback>{roleDetails[role].initials}</AvatarFallback>
            </Avatar>
            <div>
              <h2>{roleDetails[role].name}</h2>
              <p>{roleDetails[role].title}</p>
            </div>
            <Button variant="outline" size="sm" className="ml-auto" onClick={onExit}>
              <LogOut />
              Exit
            </Button>
          </div>
          <div className="settings-fields">
            <label>
              Display name
              <Input value={roleDetails[role].name} readOnly />
            </label>
            <label>
              Workspace email
              <Input value="user@modnexus.com" readOnly />
            </label>
            <label>
              Current role
              <Select value={role} onValueChange={(value) => onRole(value as UserRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["Editor", "Approver", "Knowledge Admin", "Administrator"] as UserRole[]).map(
                    (item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </label>
          </div>
        </section>
        <section className="settings-section">
          <div className="voice-heading">
            <div className="collection-icon collection-icon-1">
              <Bell className="size-4" />
            </div>
            <div>
              <h2>Notifications</h2>
              <p>Choose what appears in your workspace.</p>
            </div>
          </div>
          <div className="settings-toggle-row">
            <div>
              <p>Review activity</p>
              <span>When feedback or a decision is added</span>
            </div>
            <Switch checked={reviewNotifications} onCheckedChange={setReviewNotifications} />
          </div>
          <div className="settings-toggle-row">
            <div>
              <p>Weekly digest</p>
              <span>A summary of content movement</span>
            </div>
            <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
          </div>
        </section>
        <section className="settings-section roles-section">
          <div className="voice-heading">
            <div className="collection-icon collection-icon-3">
              <Users className="size-4" />
            </div>
            <div>
              <h2>Roles & capabilities</h2>
              <p>Actions vary by role.</p>
            </div>
          </div>
          <div className="roles-grid">
            {[
              { name: "Editor", text: "Create briefs, edit drafts and request changes." },
              { name: "Approver", text: "Review drafts and record approval decisions." },
              { name: "Knowledge Admin", text: "Manage sources and voice guidance." },
              { name: "Administrator", text: "Full access to all workspace controls." },
            ].map((item) => (
              <div
                key={item.name}
                className={`role-card ${role === item.name ? "role-card-current" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span>{item.name}</span>
                  {role === item.name && <Badge variant="secondary">Current</Badge>}
                </div>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="deployment-card">
          <div className="deployment-icon">
            <ShieldCheck className="size-5" />
          </div>
          <div className="flex-1">
            <span className="deployment-label">DEPLOYMENT</span>
            <h2>Running on your local infrastructure</h2>
            <p>No data leaves your network</p>
          </div>
          <Badge variant="outline" className="deployment-status">
            <span />
            Local
          </Badge>
          <p className="deployment-footnote">
            This page does not send data to an external service.
          </p>
        </section>
      </div>
    </div>
  );
}
