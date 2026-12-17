import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReviewWorkspace } from "@/components/studio/ReviewWorkspace";
import type { UserRole } from "@/types/content";

const open = async (requestId: string, role: UserRole = "Editor") => {
  render(
    <ReviewWorkspace requestId={requestId} role={role} onUpdate={() => {}} onBack={() => {}} />,
  );
  await screen.findByText("Review history");
};

describe("Review workspace · feedback", () => {
  it("shows who asked for changes, when and what, near the top", async () => {
    await open("CG-2047");
    const banner = await screen.findByRole("status");
    expect(within(banner).getByText("Jordan Lee requested changes")).toBeInTheDocument();
    expect(within(banner).getByText(/Approver · Today, 9:18 AM/)).toBeInTheDocument();
    expect(within(banner).getByText(/Lead with the operating-model problem/)).toBeInTheDocument();
    expect(screen.queryByText(/No feedback yet/)).not.toBeInTheDocument();
  });

  it("sending feedback records the author and time and keeps the version", async () => {
    await open("CG-2048");
    expect(screen.getAllByText("v3").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Request changes/ }));
    fireEvent.change(await screen.findByPlaceholderText("What should be revised?"), {
      target: { value: "Shorten the intro." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));

    const history = document.getElementById("review-history");
    await waitFor(() => expect(history?.textContent).toContain("Shorten the intro."));
    expect(history?.textContent).toContain("Maya Chen");
    expect(history?.textContent).toMatch(/Editor · requested changes/);
    expect(history?.textContent).toMatch(/Today, \d{1,2}:\d{2} (AM|PM)/);
    expect(history?.textContent).toContain("Version 3");
    expect(screen.queryByText("v4")).not.toBeInTheDocument();
  });

  it("makes a new version only after the text is edited and saved", async () => {
    await open("CG-2045");
    fireEvent.click(screen.getByLabelText("Edit draft"));
    const box = await screen.findByRole("textbox");
    fireEvent.change(box, { target: { value: `${(box as HTMLTextAreaElement).value} More.` } });

    fireEvent.click(await screen.findByRole("button", { name: /Save as v4/ }));
    await waitFor(() => expect(screen.getAllByText("v4").length).toBeGreaterThan(0));
    expect(screen.queryByRole("button", { name: /Save as/ })).not.toBeInTheDocument();
  });
});
