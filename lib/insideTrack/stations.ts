import { COMPETENCY_LABELS, type Competency, type ResumeData } from "@/lib/resume/types";
import { STATIONS, type Station, type StationId } from "./map";

export type StationStatus = "empty" | "started" | "done";

export function statusOf(data: ResumeData, id: StationId): StationStatus {
  return data.meta.insideTrack[id]?.status ?? "empty";
}

export function entriesFor(data: ResumeData, s: Station) {
  return s.kinds ? data.experience.filter((e) => s.kinds!.includes(e.kind)) : [];
}

/** One-line summary shown inside a completed box, e.g. "2 entries · Teamwork, Leadership". */
export function stationSummary(data: ResumeData, s: Station): string {
  if (s.kinds) {
    const list = entriesFor(data, s);
    const counts = new Map<Competency, number>();
    for (const e of list) for (const b of e.bullets) for (const c of b.competencies) counts.set(c, (counts.get(c) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => COMPETENCY_LABELS[c].replace(/ & .*/, ""));
    const n = `${list.length} ${list.length === 1 ? "entry" : "entries"}`;
    return top.length ? `${n} · ${top.join(", ")}` : n;
  }
  switch (s.id) {
    case "name": return data.contact.name || "Contact added";
    case "major": { const e = data.education[0]; return [e?.major, e?.minor && `minor in ${e.minor}`].filter(Boolean).join(", ") || e?.degree || "Education added"; }
    case "exploring": return data.targetRole || "Interests noted";
    case "short-term": return data.summary ? "Plans and summary" : "Plans noted";
    case "long-term": return "Reflection saved";
    default: return "";
  }
}

/** What a station needs before it can be marked complete; null when it is ready. */
export function completeBlocker(data: ResumeData, s: Station): string | null {
  if (s.kinds) return entriesFor(data, s).some((e) => e.title.trim() || e.org.trim()) ? null : "Add at least one entry with a title or organization, or skip this station.";
  switch (s.id) {
    case "name": return data.contact.name.trim() ? (data.contact.email?.trim() ? null : "Add an email address employers can reach.") : "Add your name.";
    case "major": { const e = data.education[0]; return e && (e.major?.trim() || e.degree.trim()) ? null : "Add your degree or major."; }
    case "exploring": return data.targetRole?.trim() || data.meta.insideTrack.exploring?.notes?.trim() ? null : "Name at least one role or field you're curious about.";
    case "short-term": return data.meta.insideTrack["short-term"]?.notes?.trim() || data.summary?.trim() ? null : "Write a line about what's next for you.";
    case "long-term": return data.meta.longTermPlans?.trim() ? null : "Write a line about where you'd love to be.";
    default: return null;
  }
}

export function canFinish(data: ResumeData) {
  return statusOf(data, "name") === "done" && statusOf(data, "major") === "done";
}

/** Furthest station the student has reached, used to decide which track segments are already solid. */
export function furthestReached(data: ResumeData) {
  let max = 0;
  STATIONS.forEach((s, i) => { if (statusOf(data, s.id) !== "empty") max = Math.max(max, i); });
  return max;
}

/** One-line summary built only from the student's own short-term plans (no new facts). */
export function draftSummary(data: ResumeData): string | null {
  const plan = data.meta.insideTrack["short-term"]?.notes?.trim();
  if (!plan || /not sure/i.test(plan)) return null;
  const major = data.education[0]?.major;
  return `${major ? `${major} student` : "Student"} seeking ${plan.replace(/^(a |an |to )/i, "").replace(/\.$/, "").toLowerCase()}`;
}
