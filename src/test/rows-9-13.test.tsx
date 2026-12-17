import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ContentStudio } from "@/components/studio/ContentStudio";
import { ReviewWorkspace } from "@/components/studio/ReviewWorkspace";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(() => vi.restoreAllMocks());

const enter = async () => {
  render(<ContentStudio />);
  fireEvent.click(screen.getByRole("button", { name: /Enter workspace/ }));
  await screen.findByRole("region", { name: "Long-form article" });
};
const openLibrary = async () => {
  await enter();
  fireEvent.click(screen.getByRole("button", { name: /Content Library/ }));
  await screen.findByRole("columnheader", { name: /AUTHOR/ });
};
const authorsInTable = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[3]?.textContent ?? "");

describe("Rows 9 and 11 · header popups", () => {
  it("closes the role menu on Escape and the notifications on an outside click", async () => {
    await enter();
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    expect(screen.getByText("Switch role")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Switch role")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(/all caught up/)).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByText(/all caught up/)).not.toBeInTheDocument();
  });
});

describe("Rows 10 and 11 · Content Library", () => {
  it("has an Author column that can be sorted both ways", async () => {
    await openLibrary();
    const header = screen.getByRole("columnheader", { name: /AUTHOR/ });
    expect(header).toHaveAttribute("aria-sort", "none");

    fireEvent.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    const asc = authorsInTable();
    expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b)));

    fireEvent.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(authorsInTable()).toEqual([...asc].reverse());

    fireEvent.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "none");
  });

  it("offers an author filter next to the format filter", async () => {
    await openLibrary();
    expect(screen.getByLabelText("Filter by author")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by format")).toBeInTheDocument();
  });

  it("closes the status filter on Escape and on an outside click", async () => {
    await openLibrary();
    const open = () => fireEvent.click(screen.getByRole("button", { name: /^Status/ }));
    open();
    expect(screen.getByText("Filter by status")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Filter by status")).not.toBeInTheDocument();
    open();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByText("Filter by status")).not.toBeInTheDocument();
  });
});

describe("Row 13 · guardrail thresholds", () => {
  it("expands to show what it checks, the threshold and an example", async () => {
    await enter();
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Knowledge Admin" }));
    fireEvent.click(await screen.findByRole("button", { name: /Voice & Guardrails/ }));

    const row = await screen.findByRole("button", { name: /Claim grounding/ });
    expect(row).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(row);
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("What it checks")).toBeInTheDocument();
    expect(screen.getByText("Threshold")).toBeInTheDocument();
    expect(screen.getByText("Example")).toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.queryByText("What it checks")).not.toBeInTheDocument();
  });
});

describe("Row 12 · comment on selected text", () => {
  it("attaches the selected sentence to the feedback", async () => {
    render(
      <ReviewWorkspace requestId="CG-2048" role="Editor" onUpdate={() => {}} onBack={() => {}} />,
    );
    await screen.findByText("Review history");
    const prose = document.querySelector(".draft-prose") as HTMLElement;
    const paragraph = prose.querySelector("p") as HTMLElement;
    vi.spyOn(window, "getSelection").mockReturnValue({
      isCollapsed: false,
      toString: () => "Teams may reduce processing time",
      anchorNode: paragraph,
    } as unknown as Selection);

    fireEvent.mouseUp(paragraph);
    fireEvent.click(await screen.findByRole("button", { name: "Comment on selection" }));
    expect(screen.getByText("Comment on this text")).toBeInTheDocument();

    const box = screen.getByPlaceholderText("What should be revised?");
    expect(box.className).toMatch(/resize-y/);
    fireEvent.change(box, { target: { value: "Needs a source." } });
    fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));

    const history = document.getElementById("review-history");
    await waitFor(() => expect(history?.textContent).toContain("Needs a source."));
    expect(history?.textContent).toContain("“Teams may reduce processing time”");
  });
});
