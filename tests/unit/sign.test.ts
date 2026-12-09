import { describe, it, expect } from "vitest";
import { sign, unsign } from "@/lib/sign";

describe("cookie signing", () => {
  it("round-trips a value", () => {
    expect(unsign(sign("user_123"))).toBe("user_123");
  });
  it("rejects a tampered value", () => {
    const s = sign("user_123");
    expect(unsign(s.replace("user_123", "user_999"))).toBeNull();
    expect(unsign("garbage")).toBeNull();
    expect(unsign(undefined)).toBeNull();
  });
});
