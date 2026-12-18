import { Copy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Meta description and keywords for the draft, shown beside the schema and FAQ. */
export function SeoMetaCard({
  metaDescription,
  keywords,
  onCopy,
}: {
  metaDescription: string;
  keywords: string[];
  onCopy: (text: string, label: string) => void;
}) {
  const length = metaDescription.length;
  return (
    <section className="editor-panel" aria-labelledby="seo-meta-heading">
      <h2 id="seo-meta-heading" className="text-sm font-semibold">
        SEO metadata
      </h2>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Meta description
          </h3>
          <Badge variant={length <= 160 ? "secondary" : "outline"}>{length} / 160</Badge>
        </div>
        <p className="mt-2 rounded-md bg-muted p-3 text-sm leading-6 text-foreground">
          {metaDescription}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={() => onCopy(metaDescription, "Meta description")}
        >
          <Copy />
          Copy description
        </Button>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Keywords
          </h3>
          <Badge variant="secondary">{keywords.length}</Badge>
        </div>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Keywords">
          {keywords.map((keyword) => (
            <li key={keyword}>
              <Badge variant="outline">{keyword}</Badge>
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => onCopy(keywords.join(", "), "Keywords")}
        >
          <Copy />
          Copy keywords
        </Button>
      </div>
    </section>
  );
}
