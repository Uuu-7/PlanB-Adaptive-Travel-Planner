import type { Journey } from "./types";
export function sample(): Journey {
  return {
    id: "persia-demo",
    name: "One Month in Persia",
    start: "2026-12-18",
    end: "2027-01-18",
    reference: "2026-12-29",
    demo: true,
    pace: "Slow",
    minimum: 3,
    interests: [
      "Local Culture",
      "History & Heritage",
      "Archaeology",
      "Photography",
      "Social Experiences",
    ],
    revision: 0,
    events: [
      {
        id: "return",
        name: "Return departure",
        date: "2027-01-18",
        segmentId: "tehran-return",
      },
    ],
    segments: [
      {
        id: "tehran-start",
        city: "Tehran",
        arrival: "2026-12-18",
        departure: "2026-12-23",
        constraint: "Locked",
      },
      {
        id: "kashan",
        city: "Kashan",
        arrival: "2026-12-23",
        departure: "2026-12-26",
        constraint: "Locked",
      },
      {
        id: "isfahan",
        city: "Isfahan",
        arrival: "2026-12-26",
        departure: "2027-01-01",
        constraint: "Flexible",
      },
      {
        id: "yazd",
        city: "Yazd",
        arrival: "2027-01-01",
        departure: "2027-01-06",
        constraint: "Flexible",
      },
      {
        id: "shiraz",
        city: "Shiraz",
        arrival: "2027-01-06",
        departure: "2027-01-13",
        constraint: "Preferred",
      },
      {
        id: "tehran-return",
        city: "Tehran",
        arrival: "2027-01-13",
        departure: "2027-01-18",
        constraint: "Locked",
      },
    ],
  };
}
