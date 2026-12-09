/**
 * Privacy guard (BUILD_PLAN §5.2): before text goes to a real provider, replace the student's
 * name, email, phone, street address and URLs with tokens; restore() puts them back.
 */
export type RedactionMap = Array<{ token: string; value: string }>;
export type KnownContact = { name?: string; email?: string; phone?: string };

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const URL = /\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|net|org|io|dev|me|edu|co)(?:\/[^\s|,)]*)?/gi;
const STREET = /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Ct|Court|Way|Pl|Place)\.?\b(?:,?\s*(?:Apt|Unit|#)\s*\w+)?/g;

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redact(text: string, known: KnownContact = {}, map: RedactionMap = []): { text: string; map: RedactionMap } {
  let out = text;
  const counters: Record<string, number> = {};
  const tokenFor = (kind: string, value: string) => {
    const existing = map.find((m) => m.value === value);
    if (existing) return existing.token;
    counters[kind] = (counters[kind] ?? map.filter((m) => m.token.startsWith(`[[${kind}`)).length) + 1;
    const token = counters[kind] === 1 ? `[[${kind}]]` : `[[${kind}_${counters[kind]}]]`;
    map.push({ token, value });
    return token;
  };
  // Emails before URLs so the domain isn't caught as a URL.
  out = out.replace(EMAIL, (m) => tokenFor("EMAIL", m));
  if (known.email) out = out.replace(new RegExp(escapeRe(known.email), "gi"), (m) => tokenFor("EMAIL", m));
  out = out.replace(PHONE, (m) => tokenFor("PHONE", m));
  out = out.replace(STREET, (m) => tokenFor("ADDRESS", m));
  out = out.replace(URL, (m) => (m.startsWith("[[") ? m : tokenFor("URL", m)));
  const name = known.name?.trim();
  if (name) {
    out = out.replace(new RegExp(escapeRe(name), "g"), () => tokenFor("NAME", name));
    const parts = name.split(/\s+/).filter((p) => p.length > 2);
    // Last name alone (e.g. "Kowalski, D." in citations)
    const last = parts[parts.length - 1];
    if (parts.length > 1 && last) out = out.replace(new RegExp(`\\b${escapeRe(last)}\\b`, "g"), () => tokenFor("LAST_NAME", last));
  }
  return { text: out, map };
}

export function restore(text: string, map: RedactionMap): string {
  let out = text;
  // longest tokens first so [[NAME_2]] is not clobbered by [[NAME]]
  for (const { token, value } of [...map].sort((a, b) => b.token.length - a.token.length)) {
    out = out.split(token).join(value);
  }
  return out;
}

/** Restores every string inside a JSON-like value. */
export function restoreDeep<T>(value: T, map: RedactionMap): T {
  if (!map.length) return value;
  if (typeof value === "string") return restore(value, map) as T;
  if (Array.isArray(value)) return value.map((v) => restoreDeep(v, map)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, restoreDeep(v, map)])) as T;
  }
  return value;
}
