/**
 * Deterministic rewriting helpers. They only rephrase what the student wrote: they change verb
 * forms, remove filler and first-person words, and insert [#] placeholders. They never add facts.
 */

const IRREGULAR_PAST: Record<string, string> = {
  make: "made", do: "did", run: "ran", write: "wrote", lead: "led", build: "built", keep: "kept", take: "took", give: "gave",
  teach: "taught", sell: "sold", buy: "bought", bring: "brought", drive: "drove", speak: "spoke", hold: "held", grow: "grew",
  cut: "cut", set: "set", meet: "met", win: "won", find: "found", get: "got", go: "went", see: "saw", think: "thought",
  spend: "spent", send: "sent", lend: "lent", put: "put", read: "read", shoot: "shot", begin: "began", oversee: "oversaw",
  mentor: "mentored", answer: "answered", deliver: "delivered", monitor: "monitored", host: "hosted", plan: "planned",
  ship: "shipped", stop: "stopped", prefer: "preferred", edit: "edited", visit: "visited", open: "opened", offer: "offered",
};
const E_DROP = new Set(["serve", "handle", "manage", "organize", "coordinate", "prepare", "schedule", "use", "create", "analyze", "update", "operate", "provide", "receive", "resolve", "close", "file", "measure", "restore", "place", "source", "involve", "promote", "produce", "reduce", "ensure", "rate", "store", "price", "compile", "configure", "assemble", "change", "charge", "arrange", "advise", "supervise", "facilitate", "translate", "celebrate", "generate", "participate", "evaluate", "investigate", "locate", "negotiate", "guide", "trade", "save", "solve", "share", "practice", "notice", "balance", "introduce", "price", "issue", "continue", "rescue", "value", "argue", "cure", "secure", "volunteer", "welcome", "complete", "integrate", "estimate", "automate", "calculate", "educate", "graduate", "cultivate", "advocate", "curate", "design", "type", "image", "code", "scope", "style", "date", "move", "prove", "improve", "approve", "remove", "drive", "write", "make", "take", "give", "hire", "fire", "tire", "wire", "pace", "race", "trace", "face", "stage", "engage", "encourage", "manage", "package", "license", "release", "increase", "decrease", "purchase", "raise", "praise", "pause", "cause", "excuse", "license"]);

export function gerundToBase(g: string): string {
  const w = g.toLowerCase();
  if (!w.endsWith("ing") || w.length < 5) return w;
  let stem = w.slice(0, -3);
  if (/([b-df-hj-np-tv-z])\1$/.test(stem) && !/(ss|ll|ff|zz)$/.test(stem)) stem = stem.slice(0, -1);
  if (E_DROP.has(stem + "e")) return stem + "e";
  if (/[^aeiou]l$/.test(stem) && !/ll$/.test(stem)) return stem + "e"; // handling -> handle
  if (/(v|z|c)$/.test(stem)) return stem + "e";
  return stem;
}

export function toPast(base: string): string {
  const w = base.toLowerCase();
  if (IRREGULAR_PAST[w]) return IRREGULAR_PAST[w];
  if (/ed$/.test(w)) return w;
  if (w.endsWith("e")) return w + "d";
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "ied";
  return w + "ed";
}

/** Present-tense, third-person-less form ("Serve") of a verb given as base or past. */
export function toBase(word: string): string {
  const w = word.toLowerCase();
  for (const [b, p] of Object.entries(IRREGULAR_PAST)) if (p === w) return b;
  if (w.endsWith("ied")) return w.slice(0, -3) + "y";
  if (w.endsWith("ed")) {
    const s = w.slice(0, -2);
    if (E_DROP.has(s + "e")) return s + "e";
    if (/([b-df-hj-np-tv-z])\1$/.test(s)) return s.slice(0, -1);
    return s;
  }
  if (w.endsWith("es") && /(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const CONTINUATION_VERBS = new Set(["handle", "serve", "make", "clean", "keep", "track", "take", "run", "manage", "help", "answer", "process", "restock", "train", "organize", "plan", "schedule", "write", "record", "prepare", "deliver", "greet", "open", "close", "count", "stock", "assist", "support", "review", "update", "monitor", "maintain", "coordinate", "lead", "teach", "tutor", "mentor", "create", "design", "build", "test", "analyze", "collect", "enter", "file", "order", "sell", "load", "unload", "set", "drive", "cook", "watch"]);

const WEAK_RULES: Array<{ re: RegExp; gerund: "past"; noun: string }> = [
  { re: /^(?:was |were )?responsible for\s+/i, gerund: "past", noun: "Managed " },
  { re: /^duties included\s+/i, gerund: "past", noun: "Handled " },
  { re: /^(?:was )?in charge of\s+/i, gerund: "past", noun: "Oversaw " },
  { re: /^worked on\s+/i, gerund: "past", noun: "Contributed to " },
  { re: /^(?:was )?tasked with\s+/i, gerund: "past", noun: "Handled " },
  { re: /^(?:helped|assisted) (?:with|in)\s+/i, gerund: "past", noun: "Supported " },
  { re: /^(?:participated|was involved) in\s+/i, gerund: "past", noun: "Contributed to " },
  { re: /^dealt with\s+/i, gerund: "past", noun: "Handled " },
];

/** Rewrites a leading weak phrase into an action verb. Returns null if no rule applied. */
export function fixWeakOpening(text: string, current = false): string | null {
  for (const r of WEAK_RULES) {
    const m = text.match(r.re);
    if (!m) continue;
    const rest = text.slice(m[0].length);
    const first = rest.match(/^([A-Za-z]+ing)\b(.*)$/);
    if (first) {
      const base = gerundToBase(first[1]);
      // "helped with cleaning" keeps the shared credit honest: "Helped clean"
      const tail = first[2].replace(/\b(and|or)\s+([a-z]+ing)\b/g, (whole, c: string, g: string) => !CONTINUATION_VERBS.has(gerundToBase(g)) ? whole : `${c} ${/^(helped|assisted)/i.test(m[0]) || current ? gerundToBase(g) : toPast(gerundToBase(g))}`);
      if (/^(helped|assisted)/i.test(m[0])) return `Helped ${base}${tail}`;
      return cap(current ? base : toPast(base)) + tail;
    }
    return `${r.noun}${rest}`;
  }
  return null;
}

/** Removes first-person openings ("I was", "I", "My job was to"). */
export function removeFirstPerson(text: string): string | null {
  let t = text;
  t = t.replace(/^(?:my (?:job|role|duties) (?:was|were|included) (?:to )?)/i, "");
  if (/^i (?:was|am) (?:a |an )/i.test(t)) return null; // self-description, not an action: no honest rewrite
  t = t.replace(/^i (?:was|am)\s+/i, "");
  t = t.replace(/^i\s+/i, "");
  t = t.replace(/\b(?:I|me|my|myself)\b\s*/g, "");
  t = t.replace(/\s{2,}/g, " ").trim();
  return t === text ? null : cap(t);
}

const FILLERS: Array<[RegExp, string]> = [
  [/\ba wide variety of different\b\s*/gi, ""],
  [/\ba wide variety of\b\s*/gi, "varied "],
  [/\bvarious different\b/gi, "varied"],
  [/,?\s*which involved a lot of\b/gi, ", including"],
  [/\ba lot of\b/gi, "[#]"],
  [/\bin order to\b/gi, "to"],
  [/\bthat were sent to\b/gi, "for"],
  [/\bkeeping track of them\b/gi, "tracking them"],
  [/\bon a daily basis\b/gi, "daily"],
  [/\bthe senior engineers\b/gi, "senior engineers"],
  [/\bseveral\b/gi, "[#]"],
  [/\bvery\s+/gi, ""],
  [/\bsuccessfully\s+/gi, ""],
  [/\butilize(d|s)?\b/gi, "use$1"],
  [/\s+etc\.?/gi, ""],
];
export function cutFiller(text: string): string | null {
  let t = text;
  for (const [re, rep] of FILLERS) t = t.replace(re, rep);
  t = t.replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
  return t === text ? null : t;
}

const COUNT_NOUNS = ["customers", "students", "patients", "residents", "clients", "guests", "members", "tickets", "orders", "events", "participants", "volunteers", "children", "kids", "projects", "sessions", "shifts", "calls", "requests", "employees", "staff", "players", "athletes", "teammates", "attendees", "followers", "posts", "articles", "reports", "families", "visitors", "users", "accounts", "items", "meetings", "workshops", "classes", "lessons", "applications", "cases"];
const NUMBER_RE = /(\d|\$|%|\[#\]|\bone\b|\btwo\b|\bthree\b|\bfour\b|\bfive\b|\bsix\b|\bseven\b|\beight\b|\bnine\b|\bten\b|\bdozens?\b|\bhundreds?\b|\bthousands?\b)/i;

export function hasNumber(text: string): boolean {
  return NUMBER_RE.test(text);
}

/** Inserts "[#]" before the first countable plural noun, e.g. "Served customers" -> "Served [#] customers". */
export function addCountPlaceholder(text: string): string | null {
  if (hasNumber(text)) return null;
  const re = new RegExp(`\\b(${COUNT_NOUNS.join("|")})\\b`, "gi");
  const ALLOWED_BEFORE = /^(to|for|with|of|across|among|served|trained|tutored|mentored|supported|helped|assisted|managed|led|coached|taught|greeted|recruited|resolved|processed|answered|handled|organized|planned|hosted|scheduled|serve|train|tutor|mentor|support|help|manage|lead|coach|teach|greet|resolve|process|answer|handle|organize|plan|host|schedule|reached|reach)$/i;
  for (const m of text.matchAll(re)) {
    if (m.index === undefined) continue;
    const before = text.slice(0, m.index).trim().split(/\s+/).pop() ?? "";
    if (m.index === 0 || ALLOWED_BEFORE.test(before)) return `${text.slice(0, m.index)}[#] ${text.slice(m.index)}`;
    if (/^(the|all|our|their)$/i.test(before)) return `${text.slice(0, m.index - before.length - 1)} [#] ${text.slice(m.index)}`.replace(/\s{2,}/g, " ");
  }
  return null;
}

/** Changes the opening verb's tense to match whether the role is current. */
export function fixTense(text: string, current: boolean): string | null {
  const m = text.match(/^([A-Za-z]+)(\b.*)$/);
  if (!m) return null;
  const w = m[1];
  const lower = w.toLowerCase();
  const isPast = /ed$/.test(lower) || Object.values(IRREGULAR_PAST).includes(lower);
  if (current) return null; // past tense is acceptable for completed accomplishments in a current role
  if (isPast) return null;
  if (/ing$/.test(lower)) return cap(toPast(gerundToBase(lower))) + m[2];
  return cap(toPast(toBase(lower))) + m[2];
}

export function trimEndPunct(s: string) {
  return s.replace(/[.\s]+$/, "");
}
