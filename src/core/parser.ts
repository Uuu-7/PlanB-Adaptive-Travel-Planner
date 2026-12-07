import type { Journey, Request } from "./types";
export function parseRequest(
  text: string,
  j: Journey,
): { request?: Request; error?: string } {
  const value = text.toLowerCase();
  const actions = [
    /\b(skip|remove)\b/,
    /\b(shorten|less|fewer)\b/,
    /\b(extend|more|longer|extra)\b/,
  ];
  if (actions.filter((pattern) => pattern.test(value)).length > 1)
    return {
      error: "Please confirm one action at a time using the controls below.",
    };
  if (/\b(not|don't|never|unless|maybe|or)\b/.test(value))
    return {
      error:
        "This wording is ambiguous. Please confirm the change using the structured controls.",
    };
  const candidates = j.segments.filter(
    (s) => value.includes(s.city.toLowerCase()) && s.departure > j.reference,
  );
  if (candidates.length !== 1)
    return {
      error:
        "Please select one destination below. Repeated city names and multi-city requests need structured confirmation.",
    };
  const action = /\b(skip|remove)\b/.test(value)
    ? "skip"
    : /\b(shorten|less|fewer)\b/.test(value)
      ? "shorten"
      : /\b(extend|more|longer|extra)\b/.test(value)
        ? "extend"
        : null;
  const words: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
  };
  const match = value.match(
    /\b(\d+|one|two|three|four|five|six|seven)\s+(?:more\s+|extra\s+)?nights?\b/,
  );
  const count = match ? words[match[1]] || Number(match[1]) : 0;
  if (!action || (action !== "skip" && !count))
    return {
      error:
        "This request needs clarification. Confirm a destination, action and number of nights using the controls below.",
    };
  return {
    request: {
      segmentId: candidates[0].id,
      action,
      nights: action === "skip" ? 0 : count,
    },
  };
}
