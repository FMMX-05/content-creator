import { Check, Pencil } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FeedbackComment } from "@/types/content";

/** Everything reviewers asked to change, with a shortcut into the draft and a Completed button. */
export function ReviewRequests({
  comments,
  canEdit,
  busy,
  onUpdate,
  onComplete,
}: {
  comments: FeedbackComment[];
  canEdit: boolean;
  busy: boolean;
  onUpdate: (request: FeedbackComment) => void;
  onComplete: () => void;
}) {
  const open = comments.filter((item) => !item.completedAt).reverse();
  const done = comments.filter((item) => item.completedAt).reverse();

  return (
    <section className="editor-panel mt-5" aria-labelledby="review-requests-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="review-requests-heading" className="text-sm font-semibold">
          Review requests
        </h2>
        <Badge variant="secondary">{open.length} open</Badge>
      </div>

      {comments.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No review requests yet. Use Request changes to add one.
        </p>
      )}

      <ul className="space-y-3">
        {[...open, ...done].map((item) => (
          <li
            key={item.id}
            className={`rounded-md border border-border p-3 ${item.completedAt ? "opacity-70" : ""}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{item.author}</p>
                <p className="text-xs text-muted-foreground">
                  {item.role} · {item.createdAt}
                </p>
              </div>
              {item.completedAt ? (
                <Badge variant="outline">Completed · {item.completedAt}</Badge>
              ) : (
                canEdit && (
                  <Button size="sm" variant="outline" onClick={() => onUpdate(item)}>
                    <Pencil />
                    Update request
                  </Button>
                )
              )}
            </div>
            {item.quote && (
              <p className="mt-2 border-l-2 border-border pl-2 text-xs italic text-muted-foreground">
                “{item.quote}”
              </p>
            )}
            <p className="mt-2 text-sm leading-6 text-foreground">{item.text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-xs text-muted-foreground">
          {comments.length > 0 && open.length === 0
            ? "All review requests are completed."
            : "Mark these as completed once the draft has been updated."}
        </p>
        {canEdit && (
          <Button size="sm" disabled={busy || open.length === 0} onClick={onComplete}>
            <Check />
            Completed
          </Button>
        )}
      </div>
    </section>
  );
}
