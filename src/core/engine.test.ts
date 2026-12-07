import { describe, it, expect } from "vitest";
import { sample } from "./sample";
import { generate } from "./engine";
import { freedom, validate, progress } from "./validator";
import { nights } from "./dates";
import { parseRequest } from "./parser";
const request = { segmentId: "isfahan", action: "extend" as const, nights: 2 };
describe("replanning and unified constraints", () => {
  it("computes three distinct sample strategies and dates", () => {
    const j = sample();
    const { plans } = generate(j, request);
    expect(plans).toHaveLength(3);
    expect(
      plans.map((p) => p.segments.map((s) => nights(s.arrival, s.departure))),
    ).toEqual([
      [5, 3, 8, 3, 7, 5],
      [5, 3, 8, 10, 5],
      [5, 3, 8, 4, 6, 5],
    ]);
    for (const p of plans) {
      expect(validate(j, p.segments)).toEqual([]);
      expect(
        p.segments.reduce((n, s) => n + nights(s.arrival, s.departure), 0),
      ).toBe(31);
      expect(p.segments.at(-1)).toEqual(j.segments.at(-1));
      expect(p.segments.slice(0, 2)).toEqual(j.segments.slice(0, 2));
    }
    expect(plans[2].warnings.some((w) => w.includes("preferred"))).toBe(true);
    expect(plans[0].segments.find((s) => s.id === "shiraz")?.arrival).toBe(
      "2027-01-06",
    );
  });
  it("does not mutate source on generation or a conflict", () => {
    const j = sample();
    const before = JSON.stringify(j);
    generate(j, request);
    expect(generate(j, { ...request, nights: 50 }).plans).toEqual([]);
    expect(JSON.stringify(j)).toBe(before);
  });
  it("protects completed stays and elapsed current nights", () => {
    const j = sample();
    expect(
      generate(j, { segmentId: "kashan", action: "skip", nights: 0 }).plans,
    ).toEqual([]);
    expect(
      generate(j, { segmentId: "isfahan", action: "shorten", nights: 5 }).plans,
    ).toEqual([]);
    const next = structuredClone(j.segments);
    next[2].arrival = "2026-12-27";
    expect(validate(j, next).some((e) => e.includes("Elapsed"))).toBe(true);
  });
  it("protects locked dates even if stay duration is unchanged", () => {
    const j = sample();
    const next = structuredClone(j.segments);
    next[5].arrival = "2027-01-14";
    next[5].departure = "2027-01-19";
    expect(validate(j, next).some((e) => e.includes("Locked stay"))).toBe(true);
  });
  it("keeps completed departures immutable on a transition day", () => {
    const j = sample();
    j.reference = "2026-12-26";
    j.segments[1].constraint = "Flexible";
    const next = structuredClone(j.segments);
    next[1].departure = "2026-12-27";
    next[2].arrival = "2026-12-27";
    expect(validate(j, next).some((e) => e.includes("Completed stay"))).toBe(
      true,
    );
  });
  it("handles future and ended trips", () => {
    const j = sample();
    j.reference = "2026-12-01";
    expect(freedom(j).elapsed).toBe(0);
    expect(progress(j.segments[0], j.reference)).toBe("Upcoming");
    expect(generate(j, request).plans.length).toBe(3);
    j.reference = "2027-01-20";
    expect(freedom(j)).toMatchObject({
      elapsed: 31,
      remaining: 0,
      locked: 0,
      unlocked: 0,
    });
    expect(generate(j, request).plans).toEqual([]);
  });
  it("checks a fixed event without locking its entire stay", () => {
    const j = sample();
    j.events.push({
      id: "friend",
      name: "Dinner",
      date: "2027-01-04",
      segmentId: "yazd",
    });
    const result = generate(j, request);
    expect(result.plans.length).toBeGreaterThan(0);
    expect(
      result.plans.every(
        (p) =>
          p.segments.find((s) => s.id === "yazd")?.arrival === "2027-01-03",
      ),
    ).toBe(true);
    expect(j.segments[3].constraint).toBe("Flexible");
    expect(
      result.plans.every((p) => p.segments.some((s) => s.id === "yazd")),
    ).toBe(true);
    j.events[1].date = "2027-01-01";
    expect(generate(j, request).plans).toHaveLength(0);
  });
  it("rejects stale candidates after a new lock", () => {
    const j = sample();
    const p = generate(j, request).plans[0];
    j.segments[3].constraint = "Locked";
    j.revision++;
    expect(p.sourceRevision).not.toBe(j.revision);
    expect(validate(j, p.segments).length).toBeGreaterThan(0);
  });
  it("addresses repeated city names by ID", () => {
    const j = sample();
    expect(
      generate(j, { segmentId: "tehran-return", action: "extend", nights: 1 })
        .plans,
    ).toEqual([]);
    expect(
      j.segments.filter((s) => s.city === "Tehran").map((s) => s.id),
    ).toEqual(["tehran-start", "tehran-return"]);
  });
  it("skips and shortens destinations with time conservation", () => {
    const j = sample();
    for (const r of [
      { segmentId: "yazd", action: "skip" as const, nights: 0 },
      { segmentId: "isfahan", action: "shorten" as const, nights: 1 },
    ]) {
      const result = generate(j, r);
      expect(result.plans.length).toBeGreaterThan(0);
      result.plans.forEach((p) => expect(validate(j, p.segments)).toEqual([]));
    }
    expect(
      generate(j, {
        segmentId: "yazd",
        action: "skip",
        nights: 0,
      }).plans[0].segments.some((s) => s.id === "yazd"),
    ).toBe(false);
  });
  it("computes future freedom from the real reference date", () => {
    expect(freedom(sample())).toEqual({
      total: 31,
      elapsed: 11,
      remaining: 20,
      locked: 5,
      unlocked: 15,
    });
  });
  it("guides unsupported or ambiguous natural language to controls", () => {
    const j = sample();
    expect(parseRequest("I want a slower travel pace.", j).error).toBeTruthy();
    expect(parseRequest("Skip Yazd and extend Shiraz", j).error).toBeTruthy();
    expect(
      parseRequest("I want to stay in Isfahan for two more nights.", j).request,
    ).toEqual(request);
    expect(parseRequest("Skip Yazd.", j).request?.action).toBe("skip");
    expect(parseRequest("Do not skip Yazd.", j).error).toBeTruthy();
    expect(
      parseRequest("Extend Isfahan two nights and shorten it one night.", j)
        .error,
    ).toBeTruthy();
  });
  it("rejects gaps, overlaps, invalid nights and absent events", () => {
    const j = sample();
    const next = structuredClone(j.segments);
    next[3].departure = next[3].arrival;
    expect(validate(j, next).length).toBeGreaterThan(0);
    j.events.push({
      id: "test",
      name: "Event",
      date: "2027-01-06",
      segmentId: "yazd",
    });
    expect(validate(j, j.segments).some((e) => e.includes("Fixed event"))).toBe(
      true,
    );
  });
  it("checks all candidates across different targets and requested lengths", () => {
    const j = sample();
    for (const s of j.segments)
      for (const action of ["extend", "shorten", "skip"] as const)
        for (let n = 1; n < 15; n++) {
          const { plans } = generate(j, { segmentId: s.id, action, nights: n });
          for (const p of plans) expect(validate(j, p.segments)).toEqual([]);
        }
  });
});
