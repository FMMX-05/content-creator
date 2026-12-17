import type { ContentFormat, ContentRequest } from "@/types/content";

/** The order the groups appear in on the dashboard. */
export const FORMAT_ORDER: ContentFormat[] = ["Long-form article", "LinkedIn post", "Video script"];

export interface RequestGroup {
  format: ContentFormat;
  requests: ContentRequest[];
}

/**
 * Splits a flat list of requests into one group per content format.
 * Groups come out in a fixed order, formats with no requests are left out,
 * and requests keep their original order (newest first) inside each group.
 */
export function groupByFormat(requests: ContentRequest[]): RequestGroup[] {
  return FORMAT_ORDER.map((format) => ({
    format,
    requests: requests.filter((request) => request.format === format),
  })).filter((group) => group.requests.length > 0);
}
