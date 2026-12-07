import { it, expect, vi, afterEach } from "vitest";
import { readSaved, save } from "./storage";
import { sample } from "./sample";
afterEach(() => vi.unstubAllGlobals());
it("round trips the current journey and last undo snapshot", () => {
  let value = "";
  vi.stubGlobal("localStorage", {
    setItem: (_: string, s: string) => {
      value = s;
    },
    getItem: () => value,
  });
  const original = sample();
  const changed = sample();
  changed.revision = 1;
  const state = { version: 1 as const, journey: changed, undo: original };
  expect(save(state)).toBe(true);
  expect(readSaved()).toEqual(state);
});
it("handles unavailable storage and invalid JSON", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => "{broken",
    setItem: () => {
      throw new Error("denied");
    },
  });
  expect(readSaved()).toBeNull();
  expect(save({ version: 1, journey: sample(), undo: null })).toBe(false);
});
it("rejects malformed saved journeys instead of rendering partial state", () => {
  vi.stubGlobal("localStorage", {
    getItem: () =>
      JSON.stringify({
        version: 1,
        journey: { segments: [], reference: "2026-12-29" },
        undo: null,
      }),
  });
  expect(readSaved()).toBeNull();
});
