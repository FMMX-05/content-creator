import type { UserRole } from "@/types/content";

/** The sample people behind each role. One place, so every screen names the same person. */
export const roleUsers: Record<UserRole, { name: string; title: string; initials: string }> = {
  Editor: { name: "Maya Chen", title: "Content editor", initials: "MC" },
  Approver: { name: "Jordan Lee", title: "Approver", initials: "JL" },
  "Knowledge Admin": { name: "Alex Rivera", title: "Knowledge admin", initials: "AR" },
  Administrator: { name: "Taylor Morgan", title: "Administrator", initials: "TM" },
};
