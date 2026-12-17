import type { ReactNode } from "react";
import { ArrowUpRight, Inbox, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RequestStatus, CheckLevel } from "@/types/content";

const statusClass: Record<RequestStatus | CheckLevel, string> = {
  Generating: "status-pill status-generating",
  "In Review": "status-pill status-review",
  "Changes Requested": "status-pill status-changes",
  Approved: "status-pill status-approved",
  pass: "status-pill status-approved",
  warning: "status-pill status-review",
  fail: "status-pill status-changes",
};

export function StatusBadge({ status }: { status: RequestStatus | CheckLevel }) {
  return (
    <Badge variant="outline" className={statusClass[status]}>
      {status === "pass"
        ? "Pass"
        : status === "warning"
          ? "Warning"
          : status === "fail"
            ? "Needs review"
            : status}
    </Badge>
  );
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "blue" | "green" | "amber" | "navy";
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}>
        <Icon className="size-[18px]" />
      </div>
      <p className="mt-5 text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-9 text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  compact = false,
}: {
  title: string;
  description: string;
  action?: (() => void) | undefined;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${compact ? "py-9" : "py-16"}`}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
        <Inbox className="size-5" />
      </div>
      <h3 className="font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      {action && (
        <Button variant="outline" size="sm" className="mt-4" onClick={action}>
          <Sparkles /> Create a request <ArrowUpRight />
        </Button>
      )}
    </div>
  );
}
