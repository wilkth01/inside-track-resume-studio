import { describe, it, expect } from "vitest";
import { STATIONS, CONNECTORS, LEAD_IN, aroundStation, routeBetween } from "@/lib/insideTrack/map";

const onEdge = (s: (typeof STATIONS)[number], p: { x: number; y: number }) =>
  s.style === "circle"
    ? Math.abs(Math.hypot(p.x - (s.x + s.w / 2), p.y - (s.y + s.h / 2)) - s.w / 2) < 1.5
    : (Math.abs(p.x - s.x) < 1 || Math.abs(p.x - s.x - s.w) < 1 || Math.abs(p.y - s.y) < 1 || Math.abs(p.y - s.y - s.h) < 1);

describe("Inside Track map geometry", () => {
  it("has 12 stations and 11 connectors that join exit to entry", () => {
    expect(STATIONS).toHaveLength(12);
    expect(CONNECTORS).toHaveLength(11);
    expect(LEAD_IN[LEAD_IN.length - 1]).toEqual(STATIONS[0].entry);
    CONNECTORS.forEach((c, i) => {
      expect(c[0]).toEqual(STATIONS[i].exit);
      expect(c[c.length - 1]).toEqual(STATIONS[i + 1].entry);
    });
  });
  it("entries and exits sit on the station outline", () => {
    for (const s of STATIONS) {
      expect(onEdge(s, s.entry)).toBe(true);
      if (s.exit) expect(onEdge(s, s.exit)).toBe(true);
    }
  });
  it("routes go around boxes and reverse cleanly", () => {
    for (const s of STATIONS) for (const p of aroundStation(s)) expect(onEdge(s, p)).toBe(true);
    const f = routeBetween(2, 6), b = routeBetween(6, 2);
    expect(f[0]).toEqual(STATIONS[2].entry);
    expect(f[f.length - 1]).toEqual(STATIONS[6].entry);
    expect(b).toEqual([...f].reverse());
  });
});
