import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SourceRef = { id: string; title: string; collection: string; ref: string };
type Msg = {
  role: "user" | "assistant";
  content: string;
  sources?: SourceRef[];
  interactionId?: string | null;
  rating?: 1 | -1;
};

const PERSONAS = ["Ops and IT", "Leadership", "Underwriting", "Claims", "Finance and Billing"] as const;
const CHAT_WEBHOOK =
  import.meta.env["VITE_N8N_MXAI_WEBHOOK_URL"] ?? "http://localhost:5678/webhook/mxai-chat";
const FEEDBACK_WEBHOOK =
  import.meta.env["VITE_N8N_MXAI_FEEDBACK_URL"] ?? "http://localhost:5678/webhook/mxai-feedback";

const SUGGESTIONS = [
  "Write a LinkedIn post about modernising legacy policy administration",
  "Give me 5 blog ideas for MGA principals",
  "Turn this idea into a 60-second video script",
  "What did Treaty Oak achieve in quote activity?",
  "What should I compare in a competitor content analysis?",
  "Suggest a content calendar for next month",
];

export function MxaiPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [persona, setPersona] = useState<string>("Ops and IT");
  const [mode, setMode] = useState<"external" | "internal">("external");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    const history = messages.map(({ role, content }) => ({ role, content }));
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(CHAT_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history, persona, mode }),
      });
      if (!res.ok) throw new Error(`MXAI error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.answer ?? "No response.",
          sources: Array.isArray(data.sources) ? data.sources : [],
          interactionId: data.interactionId ?? null,
        },
      ]);
    } catch (e) {
      setMessages([
        ...next,
        {
          role: "assistant",
          content: e instanceof Error ? e.message : "Could not reach MXAI n8n webhook.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function sendFeedback(idx: number, rating: 1 | -1) {
    const target = messages[idx];
    if (!target?.interactionId) return;
    let note = "";
    if (rating === -1) {
      note = globalThis.prompt("Optional: tell MXAI what to improve next time") ?? "";
    }
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, rating } : m)));
    try {
      await fetch(FEEDBACK_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interactionId: target.interactionId, rating, note }),
      });
      toast.success(note ? "Feedback saved and learned by MXAI." : "Feedback saved.");
    } catch {
      toast.error("Failed to save feedback.");
    }
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] min-h-[520px] flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold leading-tight">MXAI</h1>
            <p className="text-sm text-muted-foreground">
              Hybrid RAG + Brand & Compliance · n8n + Qwen 3.5 (4B)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={persona} onValueChange={setPersona}>
            <SelectTrigger className="w-[175px]">
              <SelectValue placeholder="Persona" />
            </SelectTrigger>
            <SelectContent>
              {PERSONAS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex rounded-lg border bg-background p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("external")}
              className={`rounded-md px-3 py-1.5 font-medium ${mode === "external" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              External
            </button>
            <button
              type="button"
              onClick={() => setMode("internal")}
              className={`rounded-md px-3 py-1.5 font-medium ${mode === "internal" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              Internal
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => { setMessages([]); setInput(""); }}>
            New chat
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border bg-card">
        <div className="flex-1 overflow-y-auto p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p className="text-sm text-muted-foreground">
                Ask me anything grounded in Cogitate's Knowledge Base. Try one of these:
              </p>
              <div className="flex max-w-3xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-lg border bg-background px-4 py-2 text-sm hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className="max-w-[80%] space-y-2">
                    <div
                      className={
                        "whitespace-pre-wrap rounded-xl px-4 py-3 text-sm " +
                        (m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted")
                      }
                    >
                      {m.content}
                    </div>
                    {m.role === "assistant" && (
                      <div className="flex flex-wrap items-center gap-2">
                        {m.sources?.map((s) => (
                          <Badge key={s.id} variant="secondary" title={`${s.title} (${s.collection})`}>
                            {s.id} · {s.title}
                          </Badge>
                        ))}
                        {m.interactionId && (
                          <div className="ml-auto flex items-center gap-1">
                            <Button
                              variant={m.rating === 1 ? "default" : "ghost"}
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => sendFeedback(i, 1)}
                              aria-label="Helpful"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant={m.rating === -1 ? "destructive" : "ghost"}
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => sendFeedback(i, -1)}
                              aria-label="Needs improvement"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && <p className="text-sm text-muted-foreground">Searching Knowledge Base…</p>}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <div className="flex gap-3 border-t p-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={`Ask MXAI (${persona} · ${mode} mode)...`}
            className="h-11 flex-1 rounded-lg border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
          <Button onClick={() => send()} disabled={loading || !input.trim()} className="h-11">
            <Send className="mr-2 h-4 w-4" />
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
