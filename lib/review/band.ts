/** Plain-language label for an overall score. */
export function scoreBand(s: number) {
  if (s >= 85) return "Ready to Send";
  if (s >= 70) return "Almost There";
  if (s >= 55) return "Building";
  return "Getting Started";
}

export const REVIEW_TYPE_LABELS: Record<string, string> = {
  RUBRIC: "Rubric Review",
  RUBRIC_KEYWORDS: "Rubric and Keywords",
  POSTING: "Job Posting Match",
};
