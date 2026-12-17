import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listConflicts, reopenConflict, resolveConflict } from "@/services/api";
import type { DataConflict, EvidenceSource } from "@/types/content";

/** Shows sources that disagree, and lets a knowledge manager pick the right one. */
export function ConflictsSection({
  sources,
  canManage,
  userName,
}: {
  sources: EvidenceSource[];
  canManage: boolean;
  userName: string;
}) {
  const [conflicts, setConflicts] = useState<DataConflict[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void listConflicts().then((list) => {
      if (!active) return;
      setConflicts(list);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const titleOf = (id: string) => sources.find((source) => source.id === id)?.title ?? id;
  const openCount = conflicts.filter((item) => item.status === "Open").length;

  const run = async (id: string, action: () => Promise<DataConflict[]>, message: string) => {
    setBusy(id);
    try {
      setConflicts(await action());
      toast.success(message);
    } catch {
      toast.error("Couldn't save the change. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="conflict-section" aria-labelledby="conflicts-heading">
      <div className="knowledge-toolbar">
        <div>
          <h2 id="conflicts-heading">Data conflicts</h2>
          <p>
            {openCount} open · {conflicts.length - openCount} resolved
          </p>
        </div>
      </div>
      {loaded && conflicts.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          No conflicts found between your sources.
        </p>
      )}
      <div className="conflict-list">
        {conflicts.map((item) => (
          <article key={item.id} className="conflict-card" aria-label={item.topic}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">{item.topic}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
              </div>
              {item.status === "Open" ? (
                <Badge
                  variant="outline"
                  className="border-warning-border bg-warning-soft text-warning-foreground"
                >
                  Open
                </Badge>
              ) : (
                <Badge variant="secondary">Resolved</Badge>
              )}
            </div>
            <div className="conflict-claims">
              {item.claims.map((claim) => {
                const chosen = item.resolvedSourceId === claim.sourceId;
                return (
                  <div
                    key={claim.sourceId}
                    className={`conflict-claim ${chosen ? "conflict-claim-chosen" : ""}`}
                  >
                    <p className="font-semibold">{titleOf(claim.sourceId)}</p>
                    <p className="mt-1 text-muted-foreground">{claim.value}</p>
                    {item.status === "Open" && canManage && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2"
                        disabled={busy === item.id}
                        aria-label={`Use the value from ${titleOf(claim.sourceId)}`}
                        onClick={() =>
                          void run(
                            item.id,
                            () => resolveConflict(item.id, claim.sourceId, userName),
                            `Conflict resolved. Using “${titleOf(claim.sourceId)}”.`,
                          )
                        }
                      >
                        Use this value
                      </Button>
                    )}
                    {chosen && (
                      <p className="mt-2 text-[11px] font-semibold text-primary">Chosen</p>
                    )}
                  </div>
                );
              })}
            </div>
            {item.status === "Resolved" && (
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Resolved by {item.resolvedBy} · {item.resolvedAt}
                </span>
                {canManage && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy === item.id}
                    onClick={() =>
                      void run(
                        item.id,
                        () => reopenConflict(item.id, userName),
                        "Conflict reopened.",
                      )
                    }
                  >
                    Reopen
                  </Button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
