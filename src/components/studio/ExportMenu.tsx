import { useRef, useState } from "react";
import { ArrowDownToLine, ChevronDown } from "lucide-react";

import { useDismissable } from "@/hooks/use-dismissable";

/** The Export dropdown. Closes on Escape, on a click outside, and after a format is chosen. */
export function ExportMenu({
  formats,
  onSelect,
}: {
  formats: string[];
  onSelect: (format: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useDismissable(wrapperRef, open, (reason) => {
    setOpen(false);
    if (reason === "escape") triggerRef.current?.focus();
  });

  return (
    <div ref={wrapperRef} className="export-menu">
      <button
        ref={triggerRef}
        type="button"
        className="export-summary"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <ArrowDownToLine className="size-4" />
        Export
        <ChevronDown className="size-3" />
      </button>
      {open && (
        <div className="export-options" role="menu" aria-label="Export format">
          {formats.map((format) => (
            <button
              key={format}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelect(format);
              }}
            >
              {format}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
