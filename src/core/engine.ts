import type { Journey, Plan, Request, Segment } from "./types";
import { addDays, nights } from "./dates";
import { validate } from "./validator";
export function generate(
  j: Journey,
  r: Request,
): { plans: Plan[]; conflicts: string[] } {
  const target = j.segments.findIndex((s) => s.id === r.segmentId);
  const t = j.segments[target];
  if (!t) return { plans: [], conflicts: ["Select an existing destination."] };
  if (t.constraint === "Locked" || t.departure <= j.reference)
    return {
      plans: [],
      conflicts: [
        `${t.city} is locked or completed. Its stay cannot be changed.`,
      ],
    };
  if (
    !Number.isInteger(r.nights) ||
    r.nights < 0 ||
    (r.action !== "skip" && r.nights < 1)
  )
    return {
      plans: [],
      conflicts: ["Enter a positive whole number of nights."],
    };
  const original = j.segments.map((s) => nights(s.arrival, s.departure));
  const delta =
    r.action === "skip"
      ? -original[target]
      : r.action === "shorten"
        ? -r.nights
        : r.nights;
  const after = original[target] + delta;
  const min = (i: number) =>
    Math.max(
      1,
      j.segments[i].arrival < j.reference
        ? nights(j.segments[i].arrival, j.reference)
        : 1,
    );
  if (
    after < 0 ||
    (r.action !== "skip" && after < min(target)) ||
    (r.action === "skip" && t.arrival < j.reference)
  )
    return {
      plans: [],
      conflicts: [
        "The requested change would remove elapsed nights or leave an invalid stay.",
      ],
    };
  // A locked stay is a boundary: changes are balanced before the next anchor.
  let boundary = j.segments.findIndex(
    (s, i) => i > target && s.constraint === "Locked",
  );
  if (boundary < 0) boundary = j.segments.length;
  const donors = j.segments
    .map((_, i) => i)
    .filter(
      (i) =>
        i > target && i < boundary && j.segments[i].constraint !== "Locked",
    );
  const plans: Plan[] = [];
  const failures: string[] = [];
  const variants = [
    [
      "keep",
      "Keep Every Destination",
      "Concentrate the adjustment in flexible stays.",
    ],
    [
      "slow",
      "Prioritize Slow Travel",
      "Remove one flexible stop and reinvest the time in a longer stay.",
    ],
    [
      "balanced",
      "Balanced Adjustment",
      "Share the adjustment across the remaining stays.",
    ],
  ];
  for (const [id, name, strategy] of variants) {
    const counts = [...original];
    counts[target] = after;
    let debt = delta;
    const ordered = [...donors].sort(
      (a, b) =>
        Number(j.segments[a].constraint === "Preferred") -
          Number(j.segments[b].constraint === "Preferred") || a - b,
    );
    if (debt > 0 && id === "slow") {
      const skip = ordered.find(
        (i) =>
          j.segments[i].constraint === "Flexible" &&
          j.segments[i].arrival >= j.reference &&
          !j.events.some((e) => e.segmentId === j.segments[i].id) &&
          original[i] >= debt,
      );
      if (skip !== undefined) {
        counts[skip] = 0;
        debt -= original[skip];
      }
    }
    if (debt > 0) {
      if (id === "balanced") {
        while (debt > 0) {
          let changed = false;
          for (const i of donors)
            if (counts[i] > min(i) && debt > 0) {
              counts[i]--;
              debt--;
              changed = true;
            }
          if (!changed) break;
        }
      } else
        for (const i of ordered) {
          const take = Math.min(debt, counts[i] - min(i));
          counts[i] -= take;
          debt -= take;
        }
    }
    if (debt < 0) {
      const receiver = [...donors]
        .sort(
          (a, b) =>
            Number(j.segments[b].constraint === "Preferred") -
            Number(j.segments[a].constraint === "Preferred"),
        )
        .find((i) => counts[i] > 0);
      if (receiver !== undefined) {
        counts[receiver] -= debt;
        debt = 0;
      }
    }
    if (debt !== 0) {
      failures.push(
        "There are not enough adjustable future nights before the next locked stay or final departure.",
      );
      continue;
    }
    let cursor = j.start;
    const segments: Segment[] = [];
    j.segments.forEach((s, i) => {
      if (counts[i] > 0) {
        const departure = addDays(cursor, counts[i]);
        segments.push({ ...s, arrival: cursor, departure });
        cursor = departure;
      }
    });
    const errors = validate(j, segments);
    if (errors.length) {
      failures.push(...errors);
      continue;
    }
    const warnings: string[] = [];
    j.segments.forEach((s, i) => {
      if (s.constraint === "Preferred" && counts[i] !== original[i])
        warnings.push(
          `${s.city} is preferred, but its stay changes from ${original[i]} to ${counts[i]} nights.`,
        );
      if (counts[i] > 0 && counts[i] < j.minimum && counts[i] !== original[i])
        warnings.push(
          `${s.city}: ${counts[i]} nights is below your preferred minimum of ${j.minimum}.`,
        );
      if (counts[i] === 0)
        warnings.push(`${s.city} is removed from this journey.`);
    });
    if (
      (r.pace || j.pace) === "Slow" &&
      donors.some((i) => counts[i] > 0 && counts[i] < original[i])
    )
      warnings.push("Shorter stays give you less unhurried exploration time.");
    if (
      !plans.some(
        (p) => JSON.stringify(p.segments) === JSON.stringify(segments),
      )
    )
      plans.push({
        id,
        name:
          r.action === "skip" && id === "keep"
            ? "Keep Remaining Destinations"
            : name,
        strategy:
          r.action === "skip" && id === "keep"
            ? "Remove your selected stop and preserve the remaining route."
            : strategy,
        segments,
        warnings,
        benefits:
          id === "slow"
            ? "Fewer transfers and more time to settle into a place."
            : id === "balanced"
              ? "Spread the impact rather than shortening one stop heavily."
              : r.action === "skip"
                ? "Keep every remaining destination after your requested removal."
                : "Keep the original route and every destination.",
        sourceRevision: j.revision,
      });
  }
  return {
    plans,
    conflicts: plans.length
      ? []
      : [
          ...new Set(
            failures.length
              ? failures
              : ["No future flexible stay can absorb this change."],
          ),
        ],
  };
}
