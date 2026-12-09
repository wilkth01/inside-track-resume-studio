import { describe, it, expect } from "vitest";
import { redact, restore, restoreDeep } from "@/lib/llm/redact";

const TEXT = `Dana Kowalski
dkowalski@demo.widener.edu | (610) 555-0187 | 1 University Place Rd, Chester, PA | linkedin.com/in/dana-demo
Kowalski, D. (2026). Sleep and study habits [Poster].`;

describe("redact()", () => {
  it("replaces name, email, phone, street address and URLs with tokens", () => {
    const { text, map } = redact(TEXT, { name: "Dana Kowalski" });
    expect(text).not.toContain("Dana Kowalski");
    expect(text).not.toContain("dkowalski@demo.widener.edu");
    expect(text).not.toContain("555-0187");
    expect(text).not.toContain("linkedin.com");
    expect(text).not.toContain("University Place Rd");
    expect(text).not.toMatch(/Kowalski/);
    expect(text).toContain("[[NAME]]");
    expect(text).toContain("[[EMAIL]]");
    expect(text).toContain("[[PHONE]]");
    expect(text).toContain("[[URL]]");
    expect(text).toContain("[[ADDRESS]]");
    expect(map.length).toBeGreaterThanOrEqual(5);
  });
  it("keeps non-identifying text intact", () => {
    const { text } = redact(TEXT, { name: "Dana Kowalski" });
    expect(text).toContain("Sleep and study habits [Poster]");
    expect(text).toContain("Chester, PA");
  });
  it("reuses the same token for repeated values", () => {
    const { text } = redact("a@b.com and again a@b.com", {});
    expect(text).toBe("[[EMAIL]] and again [[EMAIL]]");
  });
});

describe("restore()", () => {
  it("round-trips", () => {
    const { text, map } = redact(TEXT, { name: "Dana Kowalski" });
    expect(restore(text, map)).toBe(TEXT);
  });
  it("restores inside nested model output", () => {
    const { map } = redact(TEXT, { name: "Dana Kowalski" });
    const out = restoreDeep({ contact: { name: "[[NAME]]", email: "[[EMAIL]]" }, list: ["Hi [[NAME]]"] }, map);
    expect(out).toEqual({ contact: { name: "Dana Kowalski", email: "dkowalski@demo.widener.edu" }, list: ["Hi Dana Kowalski"] });
  });
  it("does not confuse [[NAME]] with [[NAME_2]]", () => {
    const map = [{ token: "[[NAME]]", value: "A" }, { token: "[[NAME_2]]", value: "B" }];
    expect(restore("[[NAME_2]] [[NAME]]", map)).toBe("B A");
  });
});
