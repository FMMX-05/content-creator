import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PhraseInput } from "@/components/studio/PhraseInput";

const setup = (validate: (phrase: string) => string | null = () => null) => {
  const onAdd = vi.fn();
  const onCancel = vi.fn();
  render(
    <PhraseInput
      label="Phrase to avoid"
      placeholder="Type a phrase"
      validate={validate}
      onAdd={onAdd}
      onCancel={onCancel}
    />,
  );
  return { onAdd, onCancel, input: screen.getByLabelText("Phrase to avoid") };
};

describe("PhraseInput", () => {
  it("adds the phrase the user typed, trimmed", () => {
    const { onAdd, input } = setup();
    fireEvent.change(input, { target: { value: "  industry   leading " } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith("industry leading");
  });

  it("shows the validation message and does not add", () => {
    const { onAdd } = setup((phrase) => (phrase ? null : "Enter a phrase to avoid."));
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a phrase to avoid.");
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("clears the message as soon as the user types again", () => {
    const { input } = setup(() => "Nope.");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "x" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels on Escape and on the Cancel button", () => {
    const { onCancel, input } = setup();
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
