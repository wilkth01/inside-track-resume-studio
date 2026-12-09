/**
 * Mock coachTurn: a scripted conversation that follows the Inside Track station order.
 * It only records facts the student typed and drafts bullets from the student's own words.
 */
import { COMPETENCIES, COMPETENCY_LABELS, type Competency, type ExperienceKind, type ResumeData } from "@/lib/resume/types";
import type { ResumePatch } from "@/lib/resume/patch";
import { DATE_RANGE_RE, EMAIL_RE, PHONE_RE } from "@/lib/parse/heuristic";
import type { CoachTurn } from "../prompts/coachTurn";
import { mockPolish } from "./polish";

type ExpStation = { id: string; label: string; kind: ExperienceKind; ask: string; example: string };
export const EXP_STATIONS: ExpStation[] = [
  { id: "research", label: "research or creative project", kind: "research", ask: "Have you worked on any research or creative projects? Class projects count, like a lab study, a design, or a performance.", example: "Research assistant in the psychology lab" },
  { id: "paid-jobs", label: "paid job", kind: "job", ask: "Let's talk about paid work, on or off campus. Have you had a job? Dining hall, retail, babysitting, and summer jobs all count.", example: "Cashier at Acme Market" },
  { id: "internships", label: "internship, externship or co-op", kind: "internship", ask: "Have you done an internship, externship, co-op, or clinical rotation?", example: "Marketing intern at Northside Arts" },
  { id: "leadership", label: "leadership experience", kind: "leadership", ask: "Have you led anything? Officer roles, team captain, orientation leader, or running a workshop all count.", example: "Treasurer of the Finance Club" },
  { id: "civic", label: "volunteer or service experience", kind: "volunteer", ask: "Any volunteering, service learning, or advocacy? Helping out regularly at church, a food bank, or caring for a family member counts too.", example: "Volunteer at the Chester food pantry" },
  { id: "global", label: "global experience", kind: "global", ask: "Have you studied abroad, traveled for a program, or done a cultural immersion experience?", example: "Study abroad in Seville, Spain" },
  { id: "extracurriculars", label: "club, team or activity", kind: "activity", ask: "What about clubs, athletics, or performing arts?", example: "Member of the women's soccer team" },
];
const STATION_SEQ = ["name", "major", "exploring", ...EXP_STATIONS.map((s) => s.id), "short-term", "long-term", "summary", "done"];

export function nextStationAfter(id: string): string {
  const i = STATION_SEQ.indexOf(id);
  return STATION_SEQ[Math.min(i + 1, STATION_SEQ.length - 1)];
}

const YES = /^(yes|yeah|yep|sure|y|i do|i have|add another|another|definitely|ok|okay)\b/i;
const NO = /^(no|nope|not yet|n|none|skip|move on|nothing|not really|i don'?t|i haven'?t|next)\b/i;
const COMP_QR = COMPETENCIES.map((c) => COMPETENCY_LABELS[c]);

function competencyFromText(t: string): Competency | null {
  const low = t.toLowerCase();
  for (const c of COMPETENCIES) if (low.includes(COMPETENCY_LABELS[c].toLowerCase()) || low.includes(c)) return c;
  if (/lead/.test(low)) return "leadership";
  if (/team/.test(low)) return "teamwork";
  if (/communic|talk|writ|present/.test(low)) return "communication";
  if (/problem|think|analy/.test(low)) return "critical-thinking";
  if (/tech|software|computer|digital/.test(low)) return "technology";
  if (/profession|reliab|responsib/.test(low)) return "professionalism";
  if (/inclus|divers|equity/.test(low)) return "equity-inclusion";
  if (/career|grow|learn/.test(low)) return "career-self-development";
  return null;
}

function parseRole(t: string): { title: string; org: string } {
  const s = t.trim().replace(/\.$/, "");
  const at = s.match(/^(.*?)\s+(?:at|for|with|in)\s+(?:the\s+)?(.+)$/i);
  if (at) return { title: cap(at[1].replace(/^(i was|i'm|i am)\s+(an?\s+)?/i, "")), org: titleCase(at[2]) };
  const parts = s.split(/\s*,\s*/);
  return { title: cap(parts[0]), org: parts[1] ?? "" };
}
const SMALL = new Set(["of", "and", "the", "for", "at", "in", "on", "a", "an", "to"]);
function titleCase(s: string) {
  return s.replace(/[A-Za-z][\w'-]*/g, (w, i: number) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)));
}
function cap(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function previousUserMessages(history: Array<{ role: string; content: string }>, n: number): string[] {
  return history.filter((m) => m.role === "user").slice(-n).map((m) => m.content);
}

function lastOfKind(resume: ResumeData, kind: ExperienceKind) {
  const kinds: ExperienceKind[] = kind === "internship" ? ["internship", "externship", "coop"] : [kind];
  return [...resume.experience].reverse().find((e) => kinds.includes(e.kind));
}

function stationAsk(id: string, resume: ResumeData): CoachTurn {
  const st = EXP_STATIONS.find((s) => s.id === id);
  if (st) {
    const existing = resume.experience.filter((e) => (st.kind === "internship" ? ["internship", "externship", "coop"] : [st.kind]).includes(e.kind));
    if (existing.length) {
      return { reply: `I see ${existing.map((e) => `${e.title}${e.org ? ` at ${e.org}` : ""}`).join(" and ")} already. Do you have another ${st.label} to add?`, updates: [{ op: "setStation", station: id, status: "started" }], nextStep: `${id}:ask`, quickReplies: ["Yes", "Move on"] };
    }
    return { reply: st.ask, updates: [], nextStep: `${id}:ask`, quickReplies: ["Yes", "Not yet"] };
  }
  switch (id) {
    case "major":
      return { reply: "What are you studying? Tell me your major, and a minor if you have one.", updates: [], nextStep: "major:major" };
    case "exploring":
      return { reply: "What kinds of roles or fields are you interested in? It's fine to be unsure; name a few you're curious about.", updates: [], nextStep: "exploring:ask", quickReplies: ["Not sure yet"] };
    case "short-term":
      return { reply: "What's your plan for right after this? A first job, an internship, graduate school, travel?", updates: [], nextStep: "short-term:ask", quickReplies: ["First job", "Internship", "Graduate school", "Not sure yet"] };
    case "long-term":
      return { reply: "Last reflection question: where would you love to be in ten years? This stays private and won't print on your resume.", updates: [], nextStep: "long-term:ask", quickReplies: ["Skip"] };
    case "summary":
      return summaryOffer(resume);
    default:
      return { reply: "That covers every station. Choose a template next and download your resume.", updates: [], nextStep: "done" };
  }
}

function summaryOffer(resume: ResumeData): CoachTurn {
  const plan = resume.meta.insideTrack["short-term"]?.notes?.trim();
  const major = resume.education[0]?.major;
  if (!plan || /not sure/i.test(plan)) {
    return { reply: "Most undergraduate resumes don't need a summary, so we'll skip it. Your resume is ready: choose a template and download it.", updates: [{ op: "setStation", station: "short-term", status: "done" }], nextStep: "done", quickReplies: ["Choose a Template"] };
  }
  const draft = `${major ? `${major} student` : "Student"} seeking ${plan.replace(/^(a |an |to )/i, "").replace(/\.$/, "").toLowerCase()}`;
  return { reply: `Here's a one-line summary built from what you told me: "${draft}". Want to use it?`, updates: [], nextStep: "summary:confirm", quickReplies: ["Use This Summary", "Skip the Summary"] };
}

export function mockCoachTurn(ctx: { resume: ResumeData; step: string; history: Array<{ role: string; content: string }>; studentMessage: string }): CoachTurn {
  const { resume } = ctx;
  const msg = ctx.studentMessage.trim();
  const [station, sub = "ask"] = (ctx.step || "start").split(":");

  if (station === "start" || station === "") {
    if (resume.contact.name) {
      const first = resume.contact.name.split(" ")[0];
      if (resume.contact.email) return { reply: `Hi ${first}. I'll ask one question at a time and draft lines for you to approve. Nothing goes on your resume until you say so. ${stationAsk("major", resume).reply}`, updates: [{ op: "setStation", station: "name", status: "done" }], nextStep: "major:major" };
      return { reply: `Hi ${first}. I'll ask one question at a time and draft lines for you to approve. First, what email and phone number should employers use?`, updates: [], nextStep: "name:contact" };
    }
    return { reply: "Hi. I'll ask one question at a time and draft lines for you to approve. Nothing goes on your resume until you say so. First, what's your full name as you'd like it on your resume?", updates: [], nextStep: "name:name" };
  }

  if (station === "name") {
    if (sub === "name") {
      if (!msg) return { reply: "What's your full name?", updates: [], nextStep: "name:name" };
      return { reply: `Nice to meet you, ${msg.split(" ")[0]}. What email and phone number should employers use? Your Widener email works well.`, updates: [{ op: "setContact", field: "name", value: msg }], nextStep: "name:contact" };
    }
    const updates: ResumePatch[] = [];
    const email = msg.match(EMAIL_RE)?.[0];
    const phone = msg.match(PHONE_RE)?.[0];
    if (email) updates.push({ op: "setContact", field: "email", value: email });
    if (phone) updates.push({ op: "setContact", field: "phone", value: phone });
    if (!email && !NO.test(msg)) return { reply: "I didn't catch an email address. Could you type it out, like name@widener.edu?", updates, nextStep: "name:contact" };
    updates.push({ op: "setStation", station: "name", status: "done" });
    return { reply: `Got it. ${stationAsk("major", resume).reply}`, updates, nextStep: "major:major" };
  }

  if (station === "major") {
    if (sub === "major") {
      const minor = msg.match(/minor(?:ing)?\s+(?:in\s+)?([^,.]+)/i)?.[1]?.trim();
      const major = msg.replace(/,?\s*(?:and\s+)?(?:a\s+)?minor(?:ing)?\s+(?:in\s+)?[^,.]+/i, "").replace(/^(i'?m\s+)?(majoring in|studying|my major is)\s+/i, "").replace(/\.$/, "").trim();
      const updates: ResumePatch[] = [];
      if (!resume.education.length) updates.push({ op: "addEducation", education: { school: "Widener University", degree: "" } });
      updates.push({ op: "updateEducation", field: "major", value: cap(major) });
      if (minor) updates.push({ op: "updateEducation", field: "minor", value: cap(minor) });
      return { reply: "Which degree is that?", updates, nextStep: "major:degree", quickReplies: ["Bachelor of Arts", "Bachelor of Science", "Bachelor of Science in Nursing", "Associate Degree"] };
    }
    if (sub === "degree") {
      return { reply: "When do you expect to graduate?", updates: [{ op: "updateEducation", field: "degree", value: cap(msg) }], nextStep: "major:grad", quickReplies: ["May 2027", "May 2028", "May 2029", "May 2030"] };
    }
    const grad = /expected/i.test(msg) ? cap(msg) : `Expected ${cap(msg)}`;
    return { reply: `Thanks. ${stationAsk("exploring", resume).reply}`, updates: [{ op: "updateEducation", field: "gradDate", value: grad }, { op: "setStation", station: "major", status: "done" }], nextStep: "exploring:ask", quickReplies: ["Not sure yet"] };
  }

  if (station === "exploring") {
    const updates: ResumePatch[] = [{ op: "setStation", station: "exploring", status: "done" }];
    if (!/not sure/i.test(msg) && msg) updates.unshift({ op: "setTargetRole", value: cap(msg.replace(/\.$/, "")) });
    const next = stationAsk(EXP_STATIONS[0].id, resume);
    return { reply: `${/not sure/i.test(msg) ? "That's normal at this point. Your experiences will help narrow it down." : "Good to know; I'll keep that in mind."} ${next.reply}`, updates, nextStep: next.nextStep, quickReplies: next.quickReplies };
  }

  const st = EXP_STATIONS.find((s) => s.id === station);
  if (st) {
    const moveOn = (prefix: string): CoachTurn => {
      const nid = nextStationAfter(st.id);
      const next = stationAsk(nid, resume);
      return { ...next, reply: `${prefix} ${next.reply}`.trim(), updates: [{ op: "setStation", station: st.id, status: resume.experience.some((e) => e.kind === st.kind) ? "done" : "empty" }, ...next.updates] };
    };
    switch (sub) {
      case "ask":
      case "another":
        if (NO.test(msg)) return moveOn(sub === "another" ? "Great work on that one." : "No problem.");
        if (YES.test(msg) && msg.split(/\s+/).length <= 3) return { reply: `What was your role, and where? For example, "${st.example}".`, updates: [{ op: "setStation", station: st.id, status: "started" }], nextStep: `${st.id}:role` };
      // falls through: the student described the role directly
      case "role": {
        const { title, org } = parseRole(msg);
        const kind: ExperienceKind = st.kind === "internship" ? (/co-?op/i.test(msg) ? "coop" : /extern/i.test(msg) ? "externship" : "internship") : st.kind;
        return { reply: "When did you do this? For example, \"Sept 2025 - Present\" or \"Summer 2026\".", updates: [{ op: "addExperience", experience: { tempId: "new", kind, title, org } }, { op: "setStation", station: st.id, status: "started" }], nextStep: `${st.id}:when`, quickReplies: ["I'm still doing it"] };
      }
      case "when": {
        const exp = lastOfKind(resume, st.kind);
        const updates: ResumePatch[] = [];
        if (exp) {
          const m = msg.match(DATE_RANGE_RE);
          if (/still|current|present|now/i.test(msg)) {
            updates.push({ op: "updateExperience", experienceId: exp.id, field: "end", value: "Present" });
            if (m?.[1]) updates.push({ op: "updateExperience", experienceId: exp.id, field: "start", value: m[1] });
          } else if (m) {
            updates.push({ op: "updateExperience", experienceId: exp.id, field: "start", value: m[1] });
            if (m[2]) updates.push({ op: "updateExperience", experienceId: exp.id, field: "end", value: m[2] });
          } else if (msg) {
            updates.push({ op: "updateExperience", experienceId: exp.id, field: "start", value: cap(msg) });
          }
        }
        return { reply: `What did you actually do there, day to day? Write it the way you'd tell a friend.`, updates, nextStep: `${st.id}:do` };
      }
      case "do":
        return { reply: "What changed because of your work? Numbers help, even rough ones: how many people, how often, what got better.", updates: [], nextStep: `${st.id}:changed`, quickReplies: ["Not sure"] };
      case "changed":
        return { reply: "Which skill does this show most?", updates: [], nextStep: `${st.id}:skill`, quickReplies: COMP_QR };
      case "skill": {
        const exp = lastOfKind(resume, st.kind);
        const [didText, changedText] = previousUserMessages(ctx.history, 2);
        const notes = [didText, /not sure/i.test(changedText ?? "") ? "" : changedText].filter(Boolean).join(". ");
        const current = exp?.end === "Present";
        const polished = mockPolish({ notes, current, title: exp?.title });
        const comp = competencyFromText(msg);
        const proposed = polished.bullets.slice(0, 2).map((b) => ({ experienceId: exp?.id ?? "new", text: b.text, competencies: comp ? Array.from(new Set([comp, ...b.competencies])).slice(0, 2) : b.competencies }));
        const nice = comp === "leadership" ? "Nice, that's a real leadership example." : comp ? `Good, that shows ${COMPETENCY_LABELS[comp].toLowerCase()}.` : "Good.";
        return {
          reply: `${nice} Here ${proposed.length > 1 ? "are two ways" : "is a way"} to say it. Add the one that fits, edit it, or tell me what's off. Then: do you have another ${st.label}?`,
          updates: [],
          proposedBullets: proposed,
          nextStep: `${st.id}:another`,
          quickReplies: ["Add another", "Move on"],
        };
      }
    }
  }

  if (station === "short-term") {
    const updates: ResumePatch[] = [{ op: "setStation", station: "short-term", status: "done", notes: msg }];
    if (!resume.targetRole && msg && !/not sure/i.test(msg)) updates.push({ op: "setTargetRole", value: cap(msg) });
    const next = stationAsk("long-term", resume);
    return { ...next, updates };
  }
  if (station === "long-term") {
    const updates: ResumePatch[] = [{ op: "setStation", station: "long-term", status: "done" }];
    if (!/^skip$/i.test(msg)) updates.unshift({ op: "setLongTermPlans", value: msg });
    const offer = summaryOffer({ ...resume, meta: { ...resume.meta } });
    return { ...offer, reply: `Thanks for sharing that. ${offer.reply}`, updates: [...updates, ...offer.updates] };
  }
  if (station === "summary") {
    const lastAssistant = [...ctx.history].reverse().find((m) => m.role === "assistant")?.content ?? "";
    const draft = lastAssistant.match(/"([^"]+)"/)?.[1];
    if (/use/i.test(msg) && draft) return { reply: "Added. Your resume is ready: choose a template next, then download it or send it to review.", updates: [{ op: "setSummary", value: draft }], nextStep: "done", quickReplies: ["Choose a Template"] };
    return { reply: "Skipped. Your resume is ready: choose a template next, then download it or send it to review.", updates: [], nextStep: "done", quickReplies: ["Choose a Template"] };
  }
  return { reply: "Your resume is ready. Choose a template to preview and download it, or keep adding details in the form.", updates: [], nextStep: "done", quickReplies: ["Choose a Template"] };
}
