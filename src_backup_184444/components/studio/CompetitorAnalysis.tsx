import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Competitor = { id: number; name: string; website: string; focus: string };

export function CompetitorAnalysis() {
  const [items, setItems] = useState<Competitor[]>([]);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [focus, setFocus] = useState("");

  const add = () => {
    if (!name.trim()) return;
    setItems((p) => [...p, { id: Date.now(), name, website, focus }]);
    setName(""); setWebsite(""); setFocus("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Competitor Analysis</h1>
        <p className="text-sm text-muted-foreground">Track competitors and compare their content.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Input placeholder="Competitor name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Website" value={website} onChange={(e) => setWebsite(e.target.value)} />
        <Input placeholder="Content focus" value={focus} onChange={(e) => setFocus(e.target.value)} />
        <Button onClick={add}><Plus className="mr-2 h-4 w-4" />Add competitor</Button>
      </div>
      <div className="rounded-lg border">
        {items.length === 0 && <p className="p-6 text-sm text-muted-foreground">No competitors added yet.</p>}
        {items.map((c) => (
          <div key={c.id} className="flex items-center justify-between border-b p-4 last:border-b-0">
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.website}</p>
            </div>
            <div className="flex items-center gap-3">
              {c.focus && <Badge variant="secondary">{c.focus}</Badge>}
              <Button variant="ghost" size="icon" onClick={() => setItems((p) => p.filter((x) => x.id !== c.id))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}