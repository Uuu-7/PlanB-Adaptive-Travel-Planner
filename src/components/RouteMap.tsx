import { useId, useState } from "react";
import { LockKeyhole, MapPin, Check } from "lucide-react";
import type { Journey, Segment } from "../core/types";
import {
  coordinate,
  projection,
  routeEdges,
  sameRoute,
} from "../core/geography";
import { stayChanges } from "../core/comparison";
import { progress } from "../core/validator";
import { nights, formatDate as fmt } from "../core/dates";
export interface MapProps {
  journey: Journey;
  next?: Segment[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  showList?: boolean;
}
export default function RouteMap({
  journey: j,
  next,
  selectedId,
  onSelect,
  showList = true,
}: MapProps) {
  const [localId, setLocalId] = useState(
    j.segments.find((s) => progress(s, j.reference) === "Current")?.id ||
      j.segments[0]?.id,
  );
  const selected = selectedId ?? localId;
  const active = next ?? j.segments;
  const frame = projection(j.segments);
  const arrow = useId().replaceAll(":", "");
  const changes = stayChanges(j, active);
  const unknown = j.segments.filter((s) => !coordinate(s.city));
  function select(id: string) {
    setLocalId(id);
    onSelect?.(id);
  }
  const point = (s: Segment) => {
    const c = coordinate(s.city)!;
    return frame!.project(c.lat, c.lon);
  };
  const edge = (from: string, to: string) => {
    const a = point(j.segments.find((s) => s.id === from)!);
    const b = point(j.segments.find((s) => s.id === to)!);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  return (
    <section
      className="route-map"
      aria-label={next ? "Selected route changes" : "Journey route map"}
    >
      <div className="map-heading">
        <div>
          <span className="eyebrow">A LITTLE PERSPECTIVE</span>
          <h3>
            {next ? "How does your route change?" : "Your journey, on the map."}
          </h3>
        </div>
        <span className="map-north">N ↑</span>
      </div>
      {frame ? (
        <svg
          className="geographic-map"
          viewBox="0 0 650 440"
          aria-label="Geographic city locations and illustrative visit connections"
          role="group"
        >
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5L0 10" fill="#24483e" />
            </marker>
          </defs>
          <rect width="650" height="440" fill="#eeeee0" />
          {Array.from(
            { length: Math.ceil(frame.maxLat) - Math.floor(frame.minLat) },
            (_, i) => Math.ceil(frame.minLat) + i,
          )
            .filter((lat) => lat < frame.maxLat)
            .map((lat) => {
              const p = frame.project(lat, frame.minLon);
              return (
                <g className="map-grid" key={"lat" + lat}>
                  <line x1="32" x2="618" y1={p.y} y2={p.y} />
                  <text x="8" y={p.y - 5}>
                    {lat}°N
                  </text>
                </g>
              );
            })}
          {Array.from(
            { length: Math.ceil(frame.maxLon) - Math.floor(frame.minLon) },
            (_, i) => Math.ceil(frame.minLon) + i,
          )
            .filter((lon) => lon < frame.maxLon)
            .map((lon) => {
              const p = frame.project(frame.minLat, lon);
              return (
                <g className="map-grid" key={"lon" + lon}>
                  <line y1="30" y2="410" x1={p.x} x2={p.x} />
                  <text x={p.x + 5} y="428">
                    {lon}°E
                  </text>
                </g>
              );
            })}
          <text x="510" y="65" className="map-region">
            IRAN
          </text>
          {next &&
            routeEdges(j.segments).map((e) => (
              <line
                key={"old" + e.from}
                className="original-route"
                data-route="original"
                data-from={e.from}
                data-to={e.to}
                {...edge(e.from, e.to)}
              />
            ))}
          {routeEdges(active).map((e) => (
            <line
              key={e.from}
              className="revised-route"
              data-route="revised"
              data-from={e.from}
              data-to={e.to}
              markerEnd={`url(#${arrow})`}
              {...edge(e.from, e.to)}
            />
          ))}
          {j.segments
            .filter((s) => coordinate(s.city))
            .map((s) => {
              const p = point(s);
              const i = j.segments.findIndex((x) => x.id === s.id);
              const repeats = j.segments.filter(
                (x) =>
                  x.city.trim().toLowerCase() === s.city.trim().toLowerCase(),
              );
              const index = repeats.findIndex((x) => x.id === s.id);
              const offset =
                repeats.length > 1
                  ? (index - (repeats.length - 1) / 2) * 32
                  : 0;
              const nodeY = p.y + (offset !== 0 ? -15 : 0);
              const change = changes.find((c) => c.before.id === s.id)!;
              const status = progress(s, j.reference);
              const label = `${i + 1}. ${s.city} · ${fmt(s.arrival)} · ${status}${s.constraint === "Locked" ? " · Locked" : ""}${change.removed ? " · Removed" : ""}`;
              return (
                <g key={s.id}>
                  <g
                    data-map-stop={s.id}
                    data-status={status}
                    data-constraint={s.constraint}
                    data-removed={change.removed}
                    className={`map-stop ${selected === s.id ? "selected" : ""} ${change.removed ? "removed-stop" : ""}`}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    aria-pressed={selected === s.id}
                    onClick={() => select(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        select(s.id);
                      }
                    }}
                  >
                    {offset !== 0 && (
                      <line
                        className="map-leader"
                        x1={p.x}
                        y1={p.y}
                        x2={p.x + offset}
                        y2={nodeY}
                      />
                    )}
                    <circle
                      cx={p.x + offset}
                      cy={nodeY}
                      r={selected === s.id ? 18 : 14}
                      className={`map-node ${status.toLowerCase()}`}
                    />
                    <text
                      x={p.x + offset}
                      y={nodeY + 5}
                      textAnchor="middle"
                      className="map-order"
                    >
                      {change.removed ? "×" : i + 1}
                    </text>
                    {s.constraint === "Locked" && (
                      <LockKeyhole
                        x={p.x + offset - 5}
                        y={nodeY - 25}
                        width="11"
                        height="11"
                      />
                    )}
                    <title>{label}</title>
                  </g>
                  {index === 0 && (
                    <>
                      <text x={p.x + 27} y={p.y + 10} className="map-city">
                        {s.city}
                      </text>
                      {next && change.delta !== 0 && (
                        <text
                          x={p.x + 27}
                          y={p.y + 29}
                          className={`map-delta ${change.delta > 0 ? "positive" : "negative"}`}
                        >
                          {change.removed
                            ? "Removed"
                            : `${change.delta > 0 ? "+" : ""}${change.delta} nights`}
                        </text>
                      )}
                    </>
                  )}
                </g>
              );
            })}
        </svg>
      ) : (
        <div className="map-unavailable" role="status">
          <MapPin size={26} />
          <h3>Map locations are not available for these cities yet.</h3>
          <p>Your timeline and replanning tools are ready to use.</p>
        </div>
      )}
      {next && (
        <>
          <div className="route-legend">
            <span>
              <i className="line-original" /> Original route
            </span>
            <span>
              <i className="line-revised" /> Revised route
            </span>
            <span className="negative">× Removed stops</span>
            <span className="positive">+ Extended stays</span>
            <span className="negative">− Shortened stays</span>
          </div>
          <p className="map-route-explanation">
            {sameRoute(j.segments, active)
              ? "Visit order unchanged. Stay dates or durations change; no new route is implied."
              : "The revised visit order omits the removed stops shown below."}
          </p>
        </>
      )}
      <div className="route-legend">
        <span>
          <Check size={14} /> Completed
        </span>
        <span>
          <MapPin size={14} /> Current
        </span>
        <span>○ Upcoming</span>
        <span>
          <LockKeyhole size={14} /> Locked commitments
        </span>
      </div>
      {showList && (
        <div className="mapped-stay-list" aria-label="Route stays">
          {j.segments.map((s, i) => {
            const c = changes.find((c) => c.before.id === s.id)!;
            return (
              <button
                key={s.id}
                className={selected === s.id ? "active" : ""}
                aria-pressed={selected === s.id}
                onClick={() => select(s.id)}
                data-map-list-id={s.id}
              >
                <span className="visit-number">{i + 1}</span>
                <span>
                  <strong>{s.city}</strong>
                  <small>
                    {fmt(s.arrival)} · {progress(s, j.reference)}
                    {s.constraint === "Locked" ? " · Locked" : ""}
                    {!coordinate(s.city) ? " · Map location unavailable" : ""}
                  </small>
                </span>
                <span
                  className={
                    c.delta > 0 ? "positive" : c.delta < 0 ? "negative" : ""
                  }
                >
                  {c.removed
                    ? "Removed"
                    : next && c.delta !== 0
                      ? `${nights(c.after!.arrival, c.after!.departure)} nights (${c.delta > 0 ? "+" : ""}${c.delta})`
                      : `${nights((c.after ?? s).arrival, (c.after ?? s).departure)} nights`}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {unknown.length > 0 && (
        <p className="map-warning" role="status">
          Map location unavailable: {unknown.map((s) => s.city).join(", ")}.
          Connections across unmapped stops are omitted. Use the timeline for
          the full itinerary.
        </p>
      )}
      <p className="micro">
        Repeated stays have separate visit numbers. Offset markers share the
        same city coordinates, shown by leader lines.
      </p>
      <p className="micro">
        Illustrative route connections. Actual transportation routes and
        schedules require verification.
      </p>
      <p className="map-credit">
        City coordinates:{" "}
        <a
          href="https://www.wikidata.org/wiki/Wikidata:Licensing"
          target="_blank"
          rel="noreferrer"
        >
          Wikidata · CC0
        </a>
        . Approximate city centres, shown on a local geographic grid.
      </p>
    </section>
  );
}
