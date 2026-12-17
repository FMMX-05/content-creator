import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReviewWorkspace } from "@/components/studio/ReviewWorkspace";

const CLAIM = "Teams may reduce processing time by 40% during their first quarter.";

describe("Review workspace · guardrail 'View issue'", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  const openWorkspace = async () => {
    render(
      <ReviewWorkspace requestId="CG-2048" role="Editor" onUpdate={() => {}} onBack={() => {}} />,
    );
    await screen.findByText("Guardrail report");
  };

  it("shows the flagged text, the broken rule and a suggested fix", async () => {
    await openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^Claim grounding/ }));

    expect(await screen.findByText("Rule broken")).toBeInTheDocument();
    expect(screen.getByText(`“${CLAIM}”`)).toBeInTheDocument();
    expect(screen.getByText("Suggested fix")).toBeInTheDocument();
  });

  it("scrolls to and highlights the flagged sentence in the draft", async () => {
    await openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^Claim grounding/ }));
    fireEvent.click(await screen.findByRole("button", { name: /View issue/ }));

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    const mark = document.getElementById("issue-claim-grounding");
    expect(mark).not.toBeNull();
    expect(mark?.textContent).toContain(CLAIM);
    expect(mark?.dataset["active"]).toBe("true");
  });

  it("works again on a second click and from another tab", async () => {
    await openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^Statistics/ }));
    const view = await screen.findByRole("button", { name: /View issue/ });
    fireEvent.click(view);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    fireEvent.click(view);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2));
  });
});
