import { describe, expect, it } from "vitest";

import { getDraft, saveDraftEdits, sendFeedback } from "@/services/api";

const approver = { name: "Jordan Lee", role: "Approver" } as const;

describe("feedback and versions", () => {
  it("seeds the Changes Requested request with who asked, when and what", async () => {
    const draft = await getDraft("CG-2047");
    expect(draft?.comments).toHaveLength(1);
    expect(draft?.comments[0]).toMatchObject({ author: "Jordan Lee", role: "Approver" });
    expect(draft?.comments[0]?.createdAt).toMatch(/Today/);
    expect(draft?.comments[0]?.text.length).toBeGreaterThan(10);
  });

  it("does not change the version when feedback is sent", async () => {
    const before = await getDraft("CG-2048");
    const after = await sendFeedback("CG-2048", "Please add a source.", approver);
    expect(after.version).toBe(before?.version);
    const entry = after.comments.at(-1);
    expect(entry).toMatchObject({
      author: "Jordan Lee",
      role: "Approver",
      text: "Please add a source.",
    });
    expect(entry?.createdAt).toMatch(/^Today, \d{1,2}:\d{2} (AM|PM)$/);
  });

  it("keeps comments separate for each request", async () => {
    await sendFeedback("CG-2045", "Only for 2045.", approver);
    const other = await getDraft("CG-2044");
    expect(other?.comments.some((c) => c.text === "Only for 2045.")).toBe(false);
  });

  it("raises the version only when the text really changes", async () => {
    const base = await getDraft("CG-2046");
    if (!base) throw new Error("missing draft");
    const same = await saveDraftEdits(
      "CG-2046",
      { article: base.article, linkedIn: base.linkedIn, video: base.video },
      "Maya Chen",
    );
    expect(same.version).toBe(base.version);

    const edited = await saveDraftEdits(
      "CG-2046",
      { article: `${base.article} Extra.`, linkedIn: base.linkedIn, video: base.video },
      "Maya Chen",
    );
    expect(edited.version).toBe(base.version + 1);
  });
});
