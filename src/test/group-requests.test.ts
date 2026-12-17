import { describe, expect, it } from "vitest";

import { mockRequests } from "@/data/mockData";
import { FORMAT_ORDER, groupByFormat } from "@/lib/groupRequests";
import type { ContentRequest } from "@/types/content";

const make = (id: string, format: ContentRequest["format"]): ContentRequest => ({
  id,
  topic: id,
  persona: "CTO",
  status: "In Review",
  format,
  author: "Maya Chen",
  updatedAt: "Today",
  score: 90,
});

describe("groupByFormat", () => {
  it("groups by format in a fixed order and skips empty formats", () => {
    const groups = groupByFormat([
      make("A", "Video script"),
      make("B", "Long-form article"),
      make("C", "Video script"),
    ]);
    expect(groups.map((group) => group.format)).toEqual(["Long-form article", "Video script"]);
    expect(groups[1]?.requests.map((request) => request.id)).toEqual(["A", "C"]);
  });

  it("keeps every request exactly once", () => {
    const groups = groupByFormat(mockRequests);
    const ids = groups.flatMap((group) => group.requests.map((request) => request.id));
    expect(ids.sort()).toEqual(mockRequests.map((request) => request.id).sort());
    for (const group of groups) {
      expect(group.requests.every((request) => request.format === group.format)).toBe(true);
    }
    expect(FORMAT_ORDER).toHaveLength(3);
  });

  it("returns no groups for an empty list", () => {
    expect(groupByFormat([])).toEqual([]);
  });
});
