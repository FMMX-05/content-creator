import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { ContentStudio } from "@/components/studio/ContentStudio";
import { getAuditLog, listConflicts, reopenConflict, resolveConflict } from "@/services/api";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("Data conflicts · API", () => {
  it("starts with open and resolved conflicts, then resolves and reopens one", async () => {
    const start = await listConflicts();
    expect(start.filter((item) => item.status === "Open").length).toBeGreaterThanOrEqual(2);

    const resolved = await resolveConflict("CF-02", "SRC-04", "Taylor Morgan");
    const item = resolved.find((entry) => entry.id === "CF-02");
    expect(item).toMatchObject({
      status: "Resolved",
      resolvedSourceId: "SRC-04",
      resolvedBy: "Taylor Morgan",
    });
    expect((await getAuditLog())[0]).toMatchObject({ user: "Taylor Morgan", item: "CF-02" });

    const reopened = (await reopenConflict("CF-02", "Taylor Morgan")).find(
      (entry) => entry.id === "CF-02",
    );
    expect(reopened?.status).toBe("Open");
    expect(reopened?.resolvedBy).toBeUndefined();
  });
});

describe("Data conflicts · Knowledge base page", () => {
  const openKnowledge = async (role: string) => {
    render(<ContentStudio />);
    fireEvent.click(screen.getByRole("button", { name: /Enter workspace/ }));
    await screen.findByRole("region", { name: "Long-form article" });
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    fireEvent.click(screen.getByRole("button", { name: role }));
    fireEvent.click(await screen.findByRole("button", { name: /Knowledge Base/ }));
    await screen.findByRole("heading", { name: "Data conflicts" });
  };

  it("appears above the All sources section", async () => {
    await openKnowledge("Knowledge Admin");
    const conflicts = screen.getByRole("heading", { name: "Data conflicts" });
    const sources = screen.getByRole("heading", { name: "All sources" });
    expect(
      conflicts.compareDocumentPosition(sources) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("lets a knowledge admin pick the right source", async () => {
    await openKnowledge("Knowledge Admin");
    const card = await screen.findByRole("article", { name: "Processing-time improvement" });
    expect(within(card).getAllByRole("button", { name: /Use the value from/ })).toHaveLength(2);
    fireEvent.click(
      within(card).getAllByRole("button", { name: /Use the value from/ })[0] as HTMLElement,
    );
    await waitFor(() =>
      expect(within(card).getByText(/Resolved by Alex Rivera|Resolved by/)).toBeInTheDocument(),
    );
    expect(within(card).getByText("Chosen")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Reopen" })).toBeInTheDocument();
  });
});
