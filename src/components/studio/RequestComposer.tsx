import { useState, type FormEvent } from "react";
import { Check, LockKeyhole, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createRequest } from "@/services/api";
import type { ContentFormat, ContentRequest, NewRequestInput } from "@/types/content";
import { PageTitle } from "@/components/studio/StudioUi";

const personas = [
  "VP Underwriting",
  "CTO",
  "Claims Leader",
  "MGA Principal",
  "Program Administrator",
];
const formats: ContentFormat[] = ["Long-form article", "LinkedIn post", "Video script"];
const futureFormats = ["White paper", "Email campaign", "Webinar script", "Sales deck"];

export function RequestComposer({
  author,
  onCreated,
}: {
  author: string;
  onCreated: (request: ContentRequest) => void;
}) {
  const [topic, setTopic] = useState("");
  const [persona, setPersona] = useState("VP Underwriting");
  const [intent, setIntent] = useState("");
  const [voice, setVoice] = useState("Company voice");
  const [claim, setClaim] = useState("");
  const [claims, setClaims] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<ContentFormat[]>([
    "Long-form article",
    "LinkedIn post",
  ]);
  const [submitting, setSubmitting] = useState(false);

  const addClaim = () => {
    const next = claim.trim();
    if (!next) return;
    if (claims.some((item) => item.toLowerCase() === next.toLowerCase())) {
      toast.info("That claim is already on the list.");
      return;
    }
    setClaims([...claims, next]);
    setClaim("");
  };
  const toggleFormat = (format: ContentFormat) =>
    setSelectedFormats((current) =>
      current.includes(format) ? current.filter((item) => item !== format) : [...current, format],
    );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!topic.trim() || !intent.trim() || selectedFormats.length === 0) {
      toast.error("Add a topic, search intent and at least one format to continue.");
      return;
    }
    setSubmitting(true);
    try {
      const input: NewRequestInput = {
        topic: topic.trim(),
        persona,
        intent: intent.trim(),
        claims,
        voice,
        formats: selectedFormats,
      };
      onCreated(await createRequest(input, author));
    } catch {
      toast.error("We couldn't create this request. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageTitle
        eyebrow="Content intake"
        title="New request"
        description="Give the team a clear brief. Your first draft stays in the review workspace until a person approves it."
      />
      <form onSubmit={submit} className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-7">
          <section className="form-section">
            <div className="section-heading">
              <span className="section-number">01</span>
              <div>
                <h2>What are we creating?</h2>
                <p>Start with the subject and the reader.</p>
              </div>
            </div>
            <div className="mt-6 grid gap-5">
              <div className="grid gap-2">
                <Label htmlFor="request-topic">Topic</Label>
                <Input
                  id="request-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. Your topic for the next article"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="request-persona">Target persona</Label>
                <Select value={persona} onValueChange={setPersona}>
                  <SelectTrigger id="request-persona">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {personas.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="request-intent">Primary search intent</Label>
                <Textarea
                  id="request-intent"
                  value={intent}
                  onChange={(event) => setIntent(event.target.value)}
                  placeholder="What should the reader understand or be able to do?"
                  rows={3}
                />
              </div>
              <div className="grid gap-2">
                <Label>Key claims to include</Label>
                <div className="flex gap-2">
                  <Input
                    value={claim}
                    onChange={(event) => setClaim(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addClaim();
                      }
                    }}
                    placeholder="Add an approved claim or key point"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={addClaim}
                    aria-label="Add key claim"
                  >
                    <Plus />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {claims.map((item) => (
                    <span key={item} className="claim-chip">
                      {item}
                      <button
                        type="button"
                        aria-label={`Remove ${item}`}
                        onClick={() => setClaims(claims.filter((entry) => entry !== item))}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>
          <section className="form-section">
            <div className="section-heading">
              <span className="section-number">02</span>
              <div>
                <h2>Voice & format</h2>
                <p>Shape the voice and deliverables for this brief.</p>
              </div>
            </div>
            <div className="mt-6 grid gap-6">
              <div className="grid gap-2">
                <Label htmlFor="request-voice">Voice profile</Label>
                <Select value={voice} onValueChange={setVoice}>
                  <SelectTrigger id="request-voice">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Company voice">Company voice</SelectItem>
                    <SelectItem value="Founder voice">Founder voice</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <fieldset>
                <legend className="mb-3 text-sm font-medium">
                  Output formats <span className="text-destructive">*</span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {formats.map((format) => (
                    <label
                      key={format}
                      className={`format-option ${selectedFormats.includes(format) ? "format-option-selected" : ""}`}
                    >
                      <Checkbox
                        checked={selectedFormats.includes(format)}
                        onCheckedChange={() => toggleFormat(format)}
                      />
                      <span>{format}</span>
                      {selectedFormats.includes(format) && (
                        <Check className="ml-auto size-4 text-primary" />
                      )}
                    </label>
                  ))}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {futureFormats.map((format) => (
                    <div key={format} className="format-option format-option-disabled">
                      <LockKeyhole className="size-4 shrink-0" />
                      <span>{format}</span>
                      <span className="phase-label">Phase 2</span>
                    </div>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>
          <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted-foreground">
              All generated content needs human review.
            </p>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Preparing brief…" : "Generate content"}
              <Check />
            </Button>
          </div>
        </div>
        <aside className="brief-summary">
          <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
            <Check className="size-5" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-primary">
            Brief preview
          </p>
          <h2 className="mt-2 text-xl font-semibold leading-7 text-foreground">
            {topic.trim() || "Your topic will appear here"}
          </h2>
          <div className="mt-6 space-y-4 border-t border-border pt-5">
            <SummaryLine label="Reader" value={persona} />
            <SummaryLine label="Voice" value={voice} />
            <SummaryLine label="Search intent" value={intent || "Not added yet"} />
            <SummaryLine label="Output" value={selectedFormats.join(", ") || "Choose a format"} />
            <SummaryLine
              label="Key claims"
              value={claims.length ? claims.join(" · ") : "No claims added"}
            />
          </div>
          <div className="mt-6 rounded-md bg-accent p-3 text-xs leading-5 text-accent-foreground">
            Evidence-backed drafts stay in review until a person approves them.
          </div>
        </aside>
      </form>
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
