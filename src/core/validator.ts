import type { Journey, Segment } from "./types";
import { day, nights } from "./dates";
export const progress = (s: Segment, ref: string) =>
  s.departure <= ref ? "Completed" : s.arrival > ref ? "Upcoming" : "Current";
export function validate(j: Journey, next: Segment[]): string[] {
  const errors: string[] = [];
  if (
    !next.length ||
    next[0].arrival !== j.start ||
    next.at(-1)?.departure !== j.end
  )
    errors.push("The journey start and final departure date must stay fixed.");
  if (new Set(next.map((s) => s.id)).size !== next.length)
    errors.push("Destination IDs must be unique.");
  next.forEach((s, i) => {
    if (
      !Number.isFinite(day(s.arrival)) ||
      !Number.isFinite(day(s.departure)) ||
      nights(s.arrival, s.departure) < 1
    )
      errors.push(`${s.city} must have at least one night.`);
    if (i && next[i - 1].departure !== s.arrival)
      errors.push("Stays must be continuous, without gaps or overlaps.");
    if (!j.segments.some((o) => o.id === s.id && o.city === s.city))
      errors.push("A plan cannot introduce or rename destinations.");
  });
  j.segments.forEach((s) => {
    const n = next.find((x) => x.id === s.id);
    if (
      s.departure <= j.reference &&
      (!n || n.arrival !== s.arrival || n.departure !== s.departure)
    )
      errors.push(`Completed stay: ${s.city} cannot change.`);
    if (
      s.constraint === "Locked" &&
      (!n || s.arrival !== n.arrival || s.departure !== n.departure)
    )
      errors.push(
        `Locked stay: ${s.city} (${s.arrival} to ${s.departure}) must be preserved.`,
      );
    if (s.arrival < j.reference) {
      const protectedEnd =
        s.departure < j.reference ? s.departure : j.reference;
      if (!n || s.arrival !== n.arrival || n.departure < protectedEnd)
        errors.push(`Elapsed nights in ${s.city} cannot change.`);
    }
  });
  j.events.forEach((e) => {
    const s = next.find((x) => x.id === e.segmentId);
    const original = j.segments.find((x) => x.id === e.segmentId);
    const departureEvent = e.date === j.end && original?.departure === j.end;
    if (
      !s ||
      s.arrival > e.date ||
      (departureEvent ? s.departure < e.date : s.departure <= e.date)
    )
      errors.push(
        `Fixed event: ${e.name} on ${e.date} requires its original city.`,
      );
  });
  return [...new Set(errors)];
}
export function freedom(j: Journey) {
  const total = nights(j.start, j.end);
  const elapsed = Math.max(0, Math.min(total, nights(j.start, j.reference)));
  const locked = j.segments
    .filter((s) => s.constraint === "Locked")
    .reduce(
      (n, s) =>
        n +
        Math.max(
          0,
          nights(
            s.arrival > j.reference ? s.arrival : j.reference,
            s.departure,
          ),
        ),
      0,
    );
  return {
    total,
    elapsed,
    remaining: total - elapsed,
    locked,
    unlocked: total - elapsed - locked,
  };
}
