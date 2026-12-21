import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const automation = vi.hoisted(() => ({
  listCompetitors: vi.fn(async () => [{ id: "c1", name: "Majesco", website: "https://majesco.com", focus: "Policy admin" }]),
  listLatestStudies: vi.fn(async () => [{ id: "s1", kind: "cogitate", subject: "Cogitate", summary: "Strong on modernisation.", themes: ["modernisation"], strengths: ["Clear message"], gaps: ["No video content"], subjects: [], contentIdeas: [], pages: ["https://cogitate.com/"], readable: true, createdAt: "2026-12-16T05:00:00Z", when: "Today, 10:30 AM" }]),
  listSuggestions: vi.fn(async () => [
    { id: "g1", title: "Claims intake in 60 seconds", format: "Video script", persona: "Claims Leader", reason: "Competitors have no video.", when: "Today" },
    { id: "g2", title: "Why MGAs need faster quoting", format: "LinkedIn post", persona: "MGA Principal", reason: "Market is asking about speed.", when: "Today" },
  ]),
  listApprovedSuggestions: vi.fn(async () => [{ id: "a1", title: "Already approved idea", format: "Long-form article", persona: "CTO", reason: "r", when: "Yesterday", status: "Approved", approvedBy: "Jordan Lee", approvedWhen: "Today, 9:00 AM" }]),
  approveSuggestions: vi.fn(async () => undefined),
  addCompetitor: vi.fn(async () => undefined),
  removeCompetitor: vi.fn(async () => undefined),
  dismissSuggestion: vi.fn(async () => undefined),
  startAnalysis: vi.fn(async () => Date.now()),
  nextMondayRun: () => new Date("2026-12-21T09:00:00"),
  whenLabel: () => "Today, 10:30 AM",
}));
vi.mock("@/services/automation", () => automation);
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { CompetitorAnalysis } from "@/components/studio/CompetitorAnalysis";

describe("Competitor Analysis page", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("shows competitors, automation results, suggestions and approved items from the database", async () => {
    render(<CompetitorAnalysis userName="Alex Rivera" />);
    expect(await screen.findByText("Majesco")).toBeTruthy();
    expect(screen.getByText("Strong on modernisation.")).toBeTruthy();
    expect(screen.getByText("Claims intake in 60 seconds")).toBeTruthy();
    expect(screen.getByText("Already approved idea")).toBeTruthy();
  });

  it("says when the automation runs by itself", async () => {
    render(<CompetitorAnalysis userName="Alex Rivera" />);
    await screen.findByText("Majesco");
    expect(screen.getByText(/runs automatically every monday at 9:00 am/i)).toBeTruthy();
    expect(screen.getByText(/next run: mon, dec 21, 9:00 am/i)).toBeTruthy();
  });

  it("starts the n8n workflow when Run analysis now is clicked", async () => {
    render(<CompetitorAnalysis userName="Alex Rivera" />);
    await screen.findByText("Majesco");
    fireEvent.click(screen.getByRole("button", { name: /run analysis now/i }));
    await waitFor(() => expect(automation.startAnalysis).toHaveBeenCalledWith("Alex Rivera"));
    expect(await screen.findByText(/analysis running/i)).toBeTruthy();
  });

  it("approves only the suggestions that are ticked", async () => {
    render(<CompetitorAnalysis userName="Alex Rivera" />);
    await screen.findByText("Claims intake in 60 seconds");
    const approve = screen.getByRole("button", { name: /approve selected/i }) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: /select claims intake in 60 seconds/i }));
    fireEvent.click(screen.getByRole("button", { name: /approve selected \(1\)/i }));
    await waitFor(() => expect(automation.approveSuggestions).toHaveBeenCalledWith(["g1"], "Alex Rivera"));
  });

  it("refuses to add a competitor without a website", async () => {
    render(<CompetitorAnalysis userName="Alex Rivera" />);
    await screen.findByText("Majesco");
    fireEvent.change(screen.getByLabelText("Competitor name"), { target: { value: "Acme" } });
    fireEvent.click(screen.getByRole("button", { name: /add competitor/i }));
    expect(automation.addCompetitor).not.toHaveBeenCalled();
  });
});
