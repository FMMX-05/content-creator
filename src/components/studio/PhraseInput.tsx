import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * A small "type a phrase and add it" form.
 * The parent decides what is valid (validate returns an error message, or null when fine).
 * Enter adds the phrase, Escape cancels.
 */
export function PhraseInput({
  label,
  placeholder,
  validate,
  onAdd,
  onCancel,
}: {
  label: string;
  placeholder: string;
  validate: (phrase: string) => string | null;
  onAdd: (phrase: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  const submit = () => {
    const phrase = value.trim().replace(/\s+/g, " ");
    const problem = validate(phrase);
    if (problem) {
      setError(problem);
      return;
    }
    onAdd(phrase);
  };

  return (
    <form
      className="phrase-input"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <div className="flex gap-2">
        <Input
          autoFocus
          value={value}
          maxLength={80}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
        />
        <Button type="submit" size="sm">
          Add
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
