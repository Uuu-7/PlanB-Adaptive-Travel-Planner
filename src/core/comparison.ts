import type { Journey, Segment } from "./types";
import { nights } from "./dates";

/** Display-only projections. This module never modifies or generates plans. */
export function stayChanges(original: Journey, next: Segment[]) {
  return original.segments.map((before) => {
    const after = next.find((s) => s.id === before.id);
    const delta =
      (after ? nights(after.arrival, after.departure) : 0) -
      nights(before.arrival, before.departure);
    const datesMoved =
      !!after &&
      (before.arrival !== after.arrival ||
        before.departure !== after.departure);
    return {
      before,
      after,
      delta,
      datesMoved,
      removed: !after,
      changed: !after || datesMoved,
    };
  });
}
export function fixedArrangements(original: Journey, next: Segment[]) {
  const locked = original.segments
    .filter((s) => s.constraint === "Locked")
    .map((s) => ({
      id: s.id,
      city: s.city,
      arrival: s.arrival,
      departure: s.departure,
      preserved: next.some(
        (n) =>
          n.id === s.id &&
          n.arrival === s.arrival &&
          n.departure === s.departure,
      ),
    }));
  const events = original.events.map((e) => {
    const s = next.find((s) => s.id === e.segmentId);
    const before = original.segments.find((s) => s.id === e.segmentId);
    const finalEvent =
      e.date === original.end && before?.departure === original.end;
    return {
      ...e,
      city: before?.city || "Unknown destination",
      preserved:
        !!s &&
        s.arrival <= e.date &&
        (finalEvent ? s.departure >= e.date : s.departure > e.date),
    };
  });
  const finalDatePreserved = next.at(-1)?.departure === original.end;
  return {
    locked,
    events,
    finalDatePreserved,
    allPreserved:
      finalDatePreserved &&
      locked.every((s) => s.preserved) &&
      events.every((e) => e.preserved),
  };
}
export function compareMetrics(original: Journey, next: Segment[]) {
  const changes = stayChanges(original, next);
  return {
    keptCities: new Set(next.map((s) => s.city.trim().toLowerCase())).size,
    keptStays: next.length,
    removed: changes.filter((c) => c.removed),
    affected: changes.filter((c) => c.changed).length,
    changes,
    fixed: fixedArrangements(original, next),
  };
}

export function overviewChanges(
  original: Journey,
  plans: { segments: Segment[] }[],
) {
  const changedIds = new Set(
    plans.flatMap((p) =>
      stayChanges(original, p.segments)
        .filter((c) => c.changed)
        .map((c) => c.before.id),
    ),
  );
  return {
    changed: original.segments.filter((s) => changedIds.has(s.id)),
    unchanged: original.segments.filter((s) => !changedIds.has(s.id)),
  };
}
export function commonFacts(
  original: Journey,
  plans: { segments: Segment[] }[],
) {
  return {
    fixed:
      plans.length > 0 &&
      plans.every((p) => fixedArrangements(original, p.segments).allPreserved),
    finalDate:
      plans.length > 0 &&
      plans.every((p) => p.segments.at(-1)?.departure === original.end),
    total:
      plans.length > 0 &&
      plans.every(
        (p) =>
          p.segments.reduce((n, s) => n + nights(s.arrival, s.departure), 0) ===
          nights(original.start, original.end),
      ),
  };
}
export function planValue(original: Journey, next: Segment[]) {
  const m = compareMetrics(original, next);
  const shortened = m.changes.filter((c) => !c.removed && c.delta < 0);
  if (m.removed.length && m.changes.some((c) => c.delta > 0))
    return { tag: "More depth", description: "Spend longer in fewer places." };
  if (shortened.length > 1)
    return {
      tag: "Shared impact",
      description: "Distribute changes across eligible stays.",
    };
  if (!m.removed.length)
    return {
      tag: "More places",
      description: shortened.length
        ? "Preserve every destination with shorter eligible stays."
        : "Keep every destination on your route.",
    };
  return {
    tag: "Fewer stops",
    description: "Continue with fewer stops on the remaining route.",
  };
}
