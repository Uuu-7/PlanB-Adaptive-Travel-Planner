import type { Saved, Journey } from "./types";
import { day, today } from "./dates";
const KEY = "plan-b-v1";
function isJourney(value: unknown): value is Journey {
  if (!value || typeof value !== "object") return false;
  const j = value as Journey;
  return (
    typeof j.id === "string" &&
    typeof j.name === "string" &&
    [j.start, j.end, j.reference].every(
      (s) => typeof s === "string" && Number.isFinite(day(s)),
    ) &&
    Number.isInteger(j.revision) &&
    typeof j.demo === "boolean" &&
    typeof j.pace === "string" &&
    Number.isInteger(j.minimum) &&
    j.minimum > 0 &&
    Array.isArray(j.interests) &&
    j.interests.every((i) => typeof i === "string") &&
    Array.isArray(j.events) &&
    j.events.every(
      (e) =>
        typeof e.id === "string" &&
        typeof e.name === "string" &&
        typeof e.segmentId === "string" &&
        Number.isFinite(day(e.date)),
    ) &&
    Array.isArray(j.segments) &&
    j.segments.length > 0 &&
    j.segments.every(
      (s) =>
        typeof s.id === "string" &&
        typeof s.city === "string" &&
        Number.isFinite(day(s.arrival)) &&
        Number.isFinite(day(s.departure)) &&
        ["Flexible", "Preferred", "Locked"].includes(s.constraint),
    )
  );
}
export function readSaved(): Saved | null {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) || "null");
    if (
      x?.version === 1 &&
      isJourney(x.journey) &&
      (x.undo === null || isJourney(x.undo))
    )
      return {
        ...x,
        journey: x.journey.demo
          ? x.journey
          : { ...x.journey, reference: today() },
      };
  } catch {
    /* Corrupt or unavailable storage starts a fresh session. */
  }
  return null;
}
export function save(value: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
