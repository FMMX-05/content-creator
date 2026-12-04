import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type Msg = { role: "user" | "assistant"; content: string };

const MODEL = "openai/gpt-oss-120b";
const SYSTEM_PROMPT =
  "You are MXAI, the assistant inside Content Producer Studio by ModNexus. Help with blog posts, LinkedIn posts, video scripts, content ideas, persona messaging, content calendars, competitor content analysis and editing drafts. The audience is the insurance and MGA industry. Be clear and practical, do not invent statistics, and flag any claim that needs to be verified against the knowledge base.";

const SUGGESTIONS = [
  "Write a LinkedIn post about modernising legacy policy administration",
  "Give me 5 blog ideas for MGA principals",
  "Turn this idea into a 60-second video script",
  "How can I make my draft more evidence-backed?",
  "What should I compare in a competitor content analysis?",
  "Suggest a content calendar for next month",
];

export function MxaiPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const key = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
      if (!key) throw new Error("Missing VITE_GROQ_API_KEY. Add it to .env.local and restart the dev server.");
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: SYSTEM_PROMPT }, ...next] }),
      });
      if (!res.ok) throw new Error(`Groq error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content ?? "No response.";
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages([...next, { role: "assistant", content: e instanceof Error ? e.message : "Something went wrong." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] min-h-[520px] flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold leading-tight">MXAI</h1>
            <p className="text-sm text-muted-foreground">
              Ask about your content requests, drafts, personas and competitors · groq - {MODEL}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setMessages([]); setInput(""); }}>
          New chat
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border bg-card">
        <div className="flex-1 overflow-y-auto p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p className="text-sm text-muted-foreground">
                Ask me anything about your content, drafts, personas or competitors. Try one of these:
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
                  <div
                    className={
                      "max-w-[80%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm " +
                      (m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted")
                    }
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && <p className="text-sm text-muted-foreground">Thinking…</p>}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <div className="flex gap-3 border-t p-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Ask MXAI about your content, drafts, personas..."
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