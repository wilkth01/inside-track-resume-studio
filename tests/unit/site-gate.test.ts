import { afterEach, describe, expect, it } from "vitest";
import { isPublicPath, safeNext, siteGateEnabled, siteToken, validSiteCookie } from "@/lib/siteGate";

afterEach(() => {
  delete process.env.SITE_PASSWORD;
});

describe("site gate", () => {
  it("is off without SITE_PASSWORD", () => {
    expect(siteGateEnabled()).toBe(false);
    process.env.SITE_PASSWORD = "pw";
    expect(siteGateEnabled()).toBe(true);
  });

  it("accepts its own token and rejects others; a new password invalidates old cookies", async () => {
    process.env.SITE_PASSWORD = "first";
    const t = await siteToken();
    expect(await validSiteCookie(t)).toBe(true);
    expect(await validSiteCookie(undefined)).toBe(false);
    expect(await validSiteCookie(t.slice(0, -1) + (t.endsWith("0") ? "1" : "0"))).toBe(false);
    process.env.SITE_PASSWORD = "second";
    expect(await validSiteCookie(t)).toBe(false);
  });

  it("only returns to same-site paths", () => {
    expect(safeNext("/review?x=1")).toBe("/review?x=1");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
  });

  it("lets the gate, health check and static assets through", () => {
    for (const p of ["/gate", "/api/gate", "/api/health", "/_next/static/x.js", "/brand/logos/a.png"]) expect(isPublicPath(p)).toBe(true);
    for (const p of ["/", "/review", "/admin", "/api/review", "/samples/a.pdf"]) expect(isPublicPath(p)).toBe(false);
  });
});
