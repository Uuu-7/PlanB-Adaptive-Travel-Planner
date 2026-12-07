import type { Segment } from "./types";
// Approximate city centres, WGS84. Wikidata P625, CC0; verified 2026-12-07.
// See docs/v2.1/GEOGRAPHIC_SOURCES.md for source statements and licence.
export const cities: Record<
  string,
  { lat: number; lon: number; source: string }
> = {
  tehran: {
    lat: 35.688889,
    lon: 51.389722,
    source: "https://www.wikidata.org/wiki/Q3616",
  },
  kashan: {
    lat: 33.988056,
    lon: 51.4425,
    source: "https://www.wikidata.org/wiki/Q240475",
  },
  isfahan: {
    lat: 32.6525,
    lon: 51.674722,
    source: "https://www.wikidata.org/wiki/Q42053",
  },
  yazd: {
    lat: 31.897222,
    lon: 54.3675,
    source: "https://www.wikidata.org/wiki/Q182394",
  },
  shiraz: {
    lat: 29.610278,
    lon: 52.531111,
    source: "https://www.wikidata.org/wiki/Q6397066",
  },
};
export function coordinate(city: string) {
  return cities[city.trim().toLowerCase()] ?? null;
}
export function routeEdges(segments: Segment[]) {
  return segments.slice(1).flatMap((to, i) => {
    const from = segments[i];
    return coordinate(from.city) && coordinate(to.city)
      ? [{ from: from.id, to: to.id }]
      : [];
  });
}
export function sameRoute(original: Segment[], next: Segment[]) {
  return (
    original.length === next.length &&
    original.every((s, i) => s.id === next[i].id)
  );
}
export function projection(segments: Segment[]) {
  const points = segments.flatMap((s) =>
    coordinate(s.city) ? [coordinate(s.city)!] : [],
  );
  if (!points.length) return null;
  const minLat = Math.min(...points.map((p) => p.lat)) - 0.6,
    maxLat = Math.max(...points.map((p) => p.lat)) + 0.6;
  const minLon = Math.min(...points.map((p) => p.lon)) - 0.7,
    maxLon = Math.max(...points.map((p) => p.lon)) + 0.7;
  const cos = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const scale = Math.min(
    530 / ((maxLon - minLon) * cos),
    340 / (maxLat - minLat),
  );
  const width = (maxLon - minLon) * cos * scale,
    height = (maxLat - minLat) * scale;
  const project = (lat: number, lon: number) => ({
    x: (650 - width) / 2 + (lon - minLon) * cos * scale,
    y: (440 - height) / 2 + (maxLat - lat) * scale,
  });
  return { minLat, maxLat, minLon, maxLon, project };
}
