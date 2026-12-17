import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { ContentStudio } from "@/components/studio/ContentStudio";
import { workspaceBrand } from "@/lib/brand";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const enter = async () => {
  render(<ContentStudio />);
  fireEvent.click(screen.getByRole("button", { name: /Enter workspace/ }));
  await screen.findByRole("region", { name: "Long-form article" });
};
const group = (title: string) => screen.getByText(title).closest(".terms-group") as HTMLElement;

describe("Row 14 · terminology buttons sit beside their own lists", () => {
  const openVoice = async () => {
    await enter();
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Knowledge Admin" }));
    fireEvent.click(await screen.findByRole("button", { name: /Voice & Guardrails/ }));
    await screen.findByText("Approved terminology");
  };

  it("puts each button inside the group it belongs to", async () => {
    await openVoice();
    expect(
      within(group("Approved terminology")).getByRole("button", { name: "Manage terminology" }),
    ).toBeInTheDocument();
    expect(
      within(group("Approved terminology")).getByLabelText("Add approved terminology"),
    ).toBeInTheDocument();
    expect(
      within(group("Words to avoid")).getByRole("button", { name: "Add phrase to avoid" }),
    ).toBeInTheDocument();
    expect(
      within(group("Approved terminology")).queryByRole("button", { name: "Add phrase to avoid" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the thresholds last, with no buttons under them", async () => {
    await openVoice();
    const thresholds = screen.getByText("Guardrail thresholds");
    const avoid = group("Words to avoid");
    expect(
      avoid.compareDocumentPosition(thresholds) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const card = thresholds.closest("section") as HTMLElement;
    const buttons = within(card).getAllByRole("button");
    const lastButton = buttons[buttons.length - 1] as HTMLElement;
    expect(lastButton.textContent).toMatch(/Compliance/);
  });

  it("Manage terminology jumps to the add field", async () => {
    await openVoice();
    fireEvent.click(screen.getByRole("button", { name: "Manage terminology" }));
    expect(screen.getByLabelText("Add approved terminology")).toHaveFocus();
  });

  it("Add phrase to avoid opens the input right under the Words to avoid list", async () => {
    await openVoice();
    fireEvent.click(screen.getByRole("button", { name: "Add phrase to avoid" }));
    expect(within(group("Words to avoid")).getByLabelText("Phrase to avoid")).toBeInTheDocument();
  });

  it("shows no edit buttons to a view-only role", async () => {
    await enter();
    fireEvent.click(screen.getByRole("button", { name: /Maya Chen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Administrator" }));
    fireEvent.click(await screen.findByRole("button", { name: /Voice & Guardrails/ }));
    expect(await screen.findByRole("button", { name: "Manage terminology" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Taylor Morgan/ }));
    fireEvent.click(screen.getByRole("button", { name: "Approver" }));
    expect(screen.queryByRole("button", { name: "Manage terminology" })).not.toBeInTheDocument();
  });
});

describe("Row 15 · sidebar shows Cogitate, no workspace switcher", () => {
  it("shows the Cogitate name and logo as a plain block", async () => {
    await enter();
    const brand = document.querySelector(".workspace-brand") as HTMLElement;
    expect(brand).not.toBeNull();
    const logo = within(brand).getByRole("img", { name: workspaceBrand.name });
    expect(logo).toHaveAttribute("src", workspaceBrand.logo);
    expect(workspaceBrand.logo).toMatch(/cogitate-logo\.png$/);
    expect(within(brand).getByText("Marketing workspace")).toBeInTheDocument();
    expect(within(brand).queryByRole("button")).not.toBeInTheDocument();
  });

  it("no longer has the old ModNexus workspace switcher", async () => {
    await enter();
    expect(document.querySelector(".workspace-switcher")).toBeNull();
    const sidebar = document.querySelector("aside") as HTMLElement;
    expect(within(sidebar).queryByText("ModNexus")).not.toBeInTheDocument();
  });
});
