/** Mock reviewChat: answers from the stored review results. */
export type ChatContext = {
  question: string;
  overallScore: number;
  criteria: Array<{ key: string; name: string; level: number; weight: number; rationale: string }>;
  missingKeywords: string[];
  matchedKeywords: string[];
  feedback: Array<{ lineId: string; severity: string; category: string; comment: string; rewrite?: string; lineText?: string }>;
  postingTitle?: string;
};

export function mockChatAnswer(ctx: ChatContext): string {
  const q = ctx.question.toLowerCase();
  const sorted = [...ctx.criteria].sort((a, b) => a.level - b.level || b.weight - a.weight);
  const lineRef = q.match(/\bl(?:ine)?\s*(\d+)\b/);
  if (lineRef) {
    const id = `L${lineRef[1]}`;
    const f = ctx.feedback.find((x) => x.lineId === id);
    if (!f) return `Line ${lineRef[1]} wasn't flagged, so it reads fine as it is. If you want a second opinion on it, a Career Design & Development counselor can go through it with you.`;
    return `Line ${lineRef[1]} is marked as ${f.severity === "issue" ? "an issue" : f.severity === "strength" ? "a strength" : "a suggestion"} (${f.category}). ${f.comment}${f.rewrite ? ` One way to phrase it: "${f.rewrite}". Replace any [#] with your real number.` : ""}`;
  }
  if (/keyword|missing|posting|match|ats/.test(q)) {
    if (!ctx.missingKeywords.length && !ctx.matchedKeywords.length) return "This review didn't include a keyword check. Run a Rubric + Keywords review or match a job posting to see which terms your resume shows evidence for.";
    return `Your resume already shows evidence for ${ctx.matchedKeywords.slice(0, 6).join(", ") || "a few of the terms"}. Missing ${ctx.postingTitle ? `from the ${ctx.postingTitle} posting` : "from the lists"}: ${ctx.missingKeywords.slice(0, 8).join(", ")}. Add a term only where you have real experience with it, ideally inside a bullet that shows how you used it.`;
  }
  if (/why|score|low|grade|points/.test(q)) {
    return `Your overall score is ${ctx.overallScore} out of 100. It's pulled down most by ${sorted[0].name} (level ${sorted[0].level} of 4) and ${sorted[1]?.name ?? "polish"} (level ${sorted[1]?.level ?? "-"}). ${sorted[0].rationale} Fixing the yellow issue lines first will move the score fastest.`;
  }
  if (/first|start|priorit|improve|fix|next|most/.test(q)) {
    const issues = ctx.feedback.filter((f) => f.severity === "issue").slice(0, 3);
    const steps = [
      `Work on ${sorted[0].name.toLowerCase()} first: ${sorted[0].rationale.replace(/\.$/, "")}.`,
      issues.length ? `Fix the ${issues.length} issue line${issues.length > 1 ? "s" : ""} marked in yellow (${issues.map((i) => i.lineId.replace("L", "line ")).join(", ")}).` : "Accept or edit the suggested rewrites marked in light blue.",
      `Then look at ${sorted[1]?.name.toLowerCase() ?? "the remaining suggestions"}.`,
    ];
    return steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
  }
  if (/number|quantif|metric|result/.test(q)) {
    return "Numbers help a reader picture the scale of your work. Think about how many people you served, how often you did something, how much money or time was involved, or what changed after you started. Estimates are fine if they're honest, such as \"about 40 customers per shift\". Wherever you see [#], put your real figure.";
  }
  if (/summary|objective/.test(q)) {
    return "A summary is optional for most undergraduates. If you use one, keep it to one line that names the role you want and your strongest related experience. Skip generic objectives like \"to obtain a position where I can grow\".";
  }
  if (/counsel|appointment|human|person/.test(q)) {
    return "You can book a Career Design & Development appointment from the link at the top of this page. Bring this review; a counselor can help with targeting and anything the AI can't judge.";
  }
  return `Based on this review, the biggest opportunities are ${sorted[0].name.toLowerCase()} and ${sorted[1]?.name.toLowerCase() ?? "polish"}. Ask me about a specific line (for example "line 7"), your score, or missing keywords, and I'll point you to the exact changes.`;
}
