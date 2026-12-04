import type { UserRole } from "@/types/content";

export function canApprove(role: UserRole): boolean {
  return role === "Approver" || role === "Administrator";
}

export function canEditDraft(role: UserRole): boolean {
  return role === "Editor" || role === "Administrator";
}

export function canManageKnowledge(role: UserRole): boolean {
  return role === "Knowledge Admin" || role === "Administrator";
}

export function canManageSettings(role: UserRole): boolean {
  return role === "Administrator";
}