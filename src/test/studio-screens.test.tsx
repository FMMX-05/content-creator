import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ContentStudio } from "@/components/studio/ContentStudio";

const enter = async () => {
  render(<ContentStudio />);
  fireEvent.click(screen.getByRole("button", { name: /Enter workspace/ }));
  await screen.findByRole("region", { name: "Long-form article" });
};

describe("Dashboard · requests grouped by format", () => {
  it("shows one section per format, each with its own requests and count", async () => {
    await enter();
    for (const format of ["Long-form article", "LinkedIn post", "Video script"]) {
      const section = screen.getByRole("region", { name: format });
      const rows = within(section).getAllByRole("row").length - 1; // minus header row
      expect(rows).toBeGreaterThan(0);
      expect(within(section).getByText(String(rows))).toBeInTheDocument();
    }
    // CG-2047 is a LinkedIn post, so it sits only in that section.
    const linkedin = screen.getByRole("region", { name: "LinkedIn post" });
    expect(within(linkedin).getByLabelText("Open CG-2047")).toBeInTheDocument();
    const article = screen.getByRole("region", { name: "Long-form article" });
    expect(within(article).queryByLabelText("Open CG-2047")).not.toBeInTheDocument();
  });

  it("collapses and expands a group", async () => {
    await enter();
    const section = screen.getByRole("region", { name: "Video script" });
    const header = within(section).getByRole("button", { name: /Video script/ });
    expect(header).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
    expect(within(section).queryByRole("table")).not.toBeInTheDocument();
    fireEvent.click(header);
    expect(within(section).getByRole("table")).toBeInTheDocument();
  });
});

describe("Voice & Guardrails · add phrase to avoid", () => {
  const openVoiceAsAdmin = async () => {
    await enter();
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Knowledge Admin" }));
    fireEvent.click(await screen.findByRole("button", { name: /Voice & Guardrails/ }));
    return screen.findByRole("button", { name: "Add phrase to avoid" });
  };

  it("asks for the phrase instead of adding one by itself", async () => {
    const open = await openVoiceAsAdmin();
    fireEvent.click(open);
    expect(screen.getByLabelText("Phrase to avoid")).toBeInTheDocument();
    expect(screen.queryByText("best in class")).not.toBeInTheDocument();
  });

  it("adds exactly what the user types", async () => {
    const open = await openVoiceAsAdmin();
    fireEvent.click(open);
    fireEvent.change(screen.getByLabelText("Phrase to avoid"), {
      target: { value: "industry-leading" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("industry-leading")).toBeInTheDocument();
    expect(screen.queryByLabelText("Phrase to avoid")).not.toBeInTheDocument();
    expect(screen.queryByText("best in class")).not.toBeInTheDocument();
  });

  it("rejects empty and duplicate phrases with a clear message", async () => {
    const open = await openVoiceAsAdmin();
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a phrase to avoid.");

    fireEvent.change(screen.getByLabelText("Phrase to avoid"), {
      target: { value: "REVOLUTIONARY" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("already in your words to avoid"),
    );
  });
});
