import { describe, expect, it } from "vitest";

import { canApprove, canEditDraft, canManageKnowledge, canManageSettings } from "@/lib/permissions";
import type { UserRole } from "@/types/content";

const roles: UserRole[] = ["Editor", "Approver", "Knowledge Admin", "Administrator"];

describe("sample role permissions", () => {
  it("allows only approvers and administrators to approve", () => {
    expect(roles.map(canApprove)).toEqual([false, true, false, true]);
  });

  it("allows editors and administrators to edit drafts", () => {
    expect(roles.map(canEditDraft)).toEqual([true, false, false, true]);
  });

  it("allows knowledge admins and administrators to manage sources", () => {
    expect(roles.map(canManageKnowledge)).toEqual([false, false, true, true]);
  });

  it("reserves workspace settings for administrators", () => {
    expect(roles.map(canManageSettings)).toEqual([false, false, false, true]);
  });
});