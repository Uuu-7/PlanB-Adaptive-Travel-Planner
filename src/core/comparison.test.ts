import { describe, it, expect } from "vitest";
import { compareMetrics, stayChanges, fixedArrangements } from "./comparison";
import { sample } from "./sample";
import { generate } from "./engine";
describe("display projections for decision comparison", () => {
  it("computes cities, repeat stays, deltas, removals and affected stays for generated candidates", () => {
    const j = sample();
    const { plans } = generate(j, {
      segmentId: "isfahan",
      action: "extend",
      nights: 2,
    });
    expect(
      plans.map((p) => {
        const m = compareMetrics(j, p.segments);
        return {
          cities: m.keptCities,
          stays: m.keptStays,
          affected: m.affected,
          removed: m.removed.map((c) => c.before.id),
          deltas: m.changes.map((c) => c.delta),
          fixed: m.fixed.allPreserved,
        };
      }),
    ).toEqual([
      {
        cities: 5,
        stays: 6,
        affected: 2,
        removed: [],
        deltas: [0, 0, 2, -2, 0, 0],
        fixed: true,
      },
      {
        cities: 4,
        stays: 5,
        affected: 3,
        removed: ["yazd"],
        deltas: [0, 0, 2, -5, 3, 0],
        fixed: true,
      },
      {
        cities: 5,
        stays: 6,
        affected: 3,
        removed: [],
        deltas: [0, 0, 2, -1, -1, 0],
        fixed: true,
      },
    ]);
  });
  it("counts date-only moves as affected and keeps repeated cities separate by ID", () => {
    const j = sample();
    const next = structuredClone(j.segments);
    next[3].arrival = "2027-01-02";
    next[3].departure = "2027-01-07";
    const changes = stayChanges(j, next);
    expect(changes[3]).toMatchObject({
      delta: 0,
      datesMoved: true,
      changed: true,
    });
    expect(changes[0].before.id).not.toBe(changes[5].before.id);
    expect(changes.filter((c) => c.changed)).toHaveLength(1);
  });
  it("does not claim preservation when an event, lock or departure actually moves", () => {
    const j = sample();
    const next = structuredClone(j.segments);
    next[5].arrival = "2027-01-14";
    next[5].departure = "2027-01-17";
    const m = fixedArrangements(j, next);
    expect(m.allPreserved).toBe(false);
    expect(m.finalDatePreserved).toBe(false);
    expect(m.events[0].preserved).toBe(false);
    expect(m.locked.at(-1)?.preserved).toBe(false);
  });
  it("checks independent events against their actual date, not just stay presence", () => {
    const j = sample();
    j.events.push({
      id: "dinner",
      name: "Dinner",
      date: "2027-01-02",
      segmentId: "yazd",
    });
    const p = generate(sample(), {
      segmentId: "isfahan",
      action: "extend",
      nights: 2,
    }).plans[0];
    expect(
      fixedArrangements(j, p.segments).events.find((e) => e.id === "dinner")
        ?.preserved,
    ).toBe(false);
  });
  it("supports fewer candidates and an unchanged journey without mutating inputs", () => {
    const j = sample();
    const before = JSON.stringify(j);
    expect(compareMetrics(j, j.segments)).toMatchObject({
      affected: 0,
      keptCities: 5,
      keptStays: 6,
      removed: [],
    });
    const next = j.segments.filter((s) => s.id !== "tehran-start");
    expect(compareMetrics(j, next).keptCities).toBe(5);
    expect(JSON.stringify(j)).toBe(before);
  });
});
