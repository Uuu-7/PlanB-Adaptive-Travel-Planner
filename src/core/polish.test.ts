import { describe, it, expect } from "vitest";
import { sample } from "./sample";
import { generate } from "./engine";
import { overviewChanges, commonFacts, planValue } from "./comparison";
import { coordinate, routeEdges, sameRoute, projection } from "./geography";
const candidates = () =>
  generate(sample(), { segmentId: "isfahan", action: "extend", nights: 2 })
    .plans;
describe("difference driven comparison", () => {
  it("uses the union of all changed segment IDs, with a separate unchanged group", () => {
    const j = sample();
    expect(overviewChanges(j, candidates()).changed.map((s) => s.id)).toEqual([
      "isfahan",
      "yazd",
      "shiraz",
    ]);
    expect(overviewChanges(j, candidates()).unchanged.map((s) => s.id)).toEqual(
      ["tehran-start", "kashan", "tehran-return"],
    );
  });
  it("includes date-only moves and does not merge repeated city names", () => {
    const j = sample();
    const next = structuredClone(j.segments);
    next[5].arrival = "2027-01-14";
    next[5].departure = "2027-01-19";
    expect(
      overviewChanges(j, [{ segments: next }]).changed.map((s) => s.id),
    ).toEqual(["tehran-return"]);
  });
  it("shows common facts only when every actual candidate satisfies them", () => {
    const j = sample();
    const plans = candidates();
    expect(commonFacts(j, plans)).toEqual({
      fixed: true,
      total: true,
      finalDate: true,
    });
    plans[1].segments.at(-1)!.departure = "2027-01-19";
    expect(commonFacts(j, plans)).toEqual({
      fixed: false,
      total: false,
      finalDate: false,
    });
    expect(commonFacts(j, [])).toEqual({
      fixed: false,
      total: false,
      finalDate: false,
    });
  });
  it("derives value labels from the actual changes", () => {
    const j = sample();
    expect(candidates().map((p) => planValue(j, p.segments).tag)).toEqual([
      "More places",
      "More depth",
      "Shared impact",
    ]);
  });
  it("works with one candidate rather than assuming a three-column scenario", () => {
    const j = sample();
    expect(
      overviewChanges(j, [candidates()[0]]).changed.map((s) => s.id),
    ).toEqual(["isfahan", "yazd"]);
  });
});
describe("local geographic route model", () => {
  it("stores the verified WGS84 city centres in geographical north-south order", () => {
    expect(coordinate("Tehran")!.lat).toBeCloseTo(35 + 41 / 60 + 20 / 3600, 5);
    expect(coordinate("Kashan")!.lon).toBeCloseTo(51 + 26 / 60 + 33 / 3600, 5);
    expect(coordinate("Isfahan")!.lat).toBeCloseTo(32 + 39 / 60 + 9 / 3600, 5);
    expect(coordinate("Yazd")!.lon).toBeCloseTo(54 + 22 / 60 + 3 / 3600, 5);
    expect(coordinate("Shiraz")!.lat).toBeCloseTo(29 + 36 / 60 + 37 / 3600, 5);
  });
  it("projects north upward and east rightward without displacing real coordinates", () => {
    const j = sample();
    const p = projection(j.segments)!;
    const a = coordinate("Tehran")!,
      b = coordinate("Shiraz")!,
      y = coordinate("Yazd")!;
    expect(p.project(a.lat, a.lon).y).toBeLessThan(p.project(b.lat, b.lon).y);
    expect(p.project(y.lat, y.lon).x).toBeGreaterThan(
      p.project(a.lat, a.lon).x,
    );
  });
  it("keeps duplicate visits associated with separate segment IDs", () => {
    const j = sample();
    const edges = routeEdges(j.segments);
    expect(edges[0].from).toBe("tehran-start");
    expect(edges.at(-1)!.to).toBe("tehran-return");
    expect(edges).toHaveLength(5);
  });
  it("keeps the original order when only dates and nights change", () => {
    const j = sample();
    const p = candidates()[0];
    expect(sameRoute(j.segments, p.segments)).toBe(true);
    expect(routeEdges(p.segments)).toEqual(routeEdges(j.segments));
  });
  it("connects the revised adjacent stops when Yazd is actually removed", () => {
    const j = sample();
    const p = candidates()[1];
    expect(sameRoute(j.segments, p.segments)).toBe(false);
    expect(routeEdges(p.segments)).toContainEqual({
      from: "isfahan",
      to: "shiraz",
    });
    expect(
      routeEdges(p.segments).some((e) => e.from === "yazd" || e.to === "yazd"),
    ).toBe(false);
  });
  it("never invents coordinates or bridges over an unmapped stop", () => {
    const j = sample();
    j.segments[3].city = "Unlisted place";
    expect(coordinate("Unlisted place")).toBeNull();
    expect(
      routeEdges(j.segments).some((e) => e.from === "yazd" || e.to === "yazd"),
    ).toBe(false);
    expect(routeEdges(j.segments)).not.toContainEqual({
      from: "isfahan",
      to: "shiraz",
    });
  });
  it("returns a clean unavailable state when all cities are unknown", () => {
    const j = sample();
    j.segments.forEach((s) => (s.city = "Unlisted place"));
    expect(projection(j.segments)).toBeNull();
    expect(routeEdges(j.segments)).toEqual([]);
  });
});
