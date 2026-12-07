import { Check, LockKeyhole } from "lucide-react";
import type { Journey, Segment } from "../core/types";
import { stayChanges } from "../core/comparison";
import { nights, formatDate as fmt } from "../core/dates";
const range = (s: Segment) => `${fmt(s.arrival)} – ${fmt(s.departure)}`;
function DiffRow({
  change,
}: {
  change: ReturnType<typeof stayChanges>[number];
}) {
  const { before: s, after: n, delta, datesMoved } = change;
  return (
    <div
      data-stay-id={s.id}
      className={`diff-row ${!n ? "removed" : delta > 0 ? "added" : delta < 0 ? "reduced" : ""}`}
    >
      <div className="diff-title">
        <strong>{s.city}</strong>
        <span className={delta > 0 ? "positive" : delta < 0 ? "negative" : ""}>
          {!n ? (
            "Removed"
          ) : delta ? (
            `${delta > 0 ? "+" : ""}${delta} nights`
          ) : datesMoved ? (
            "Dates shifted · nights unchanged"
          ) : s.constraint === "Locked" ? (
            <>
              <LockKeyhole size={13} /> Locked · unchanged
            </>
          ) : (
            "Unchanged"
          )}
        </span>
      </div>
      <div className="diff-values">
        <div>
          <small>ORIGINAL</small>
          <span>
            {nights(s.arrival, s.departure)} nights · {range(s)}
          </span>
        </div>
        <div>
          <small>SELECTED</small>
          <span>
            {n
              ? `${nights(n.arrival, n.departure)} nights · ${range(n)}`
              : "Removed from route"}
          </span>
        </div>
      </div>
      {datesMoved && (
        <p className="date-shift">
          {s.arrival !== n!.arrival && (
            <>
              Arrival: {fmt(s.arrival)} → {fmt(n!.arrival)}.{" "}
            </>
          )}
          {s.departure !== n!.departure && (
            <>
              Departure: {fmt(s.departure)} → {fmt(n!.departure)}.
            </>
          )}
        </p>
      )}
    </div>
  );
}
export default function PlanDiff({
  original,
  next,
}: {
  original: Journey;
  next: Segment[];
}) {
  const changes = stayChanges(original, next);
  const changed = changes.filter((c) => c.changed);
  const unchanged = changes.filter((c) => !c.changed);
  return (
    <>
      <div className="diff-legend">
        <span className="positive">+ Extended</span>
        <span className="negative">− Shortened / removed</span>
        <span>Date shifts shown separately</span>
      </div>
      <p className="diff-count">
        {changed.length} changed {changed.length === 1 ? "stay" : "stays"} ·
        shown first
      </p>
      {changed.map((change) => (
        <DiffRow key={change.before.id} change={change} />
      ))}
      {!changed.length && <p>No stay dates or durations changed.</p>}
      {unchanged.length > 0 && (
        <details className="unchanged-stays">
          <summary>
            Show {unchanged.length} unchanged{" "}
            {unchanged.length === 1 ? "stay" : "stays"}
          </summary>
          {unchanged.map((change) => (
            <DiffRow key={change.before.id} change={change} />
          ))}
        </details>
      )}
      <div className="diff-total">
        <Check size={17} /> {nights(original.start, original.end)} nights ·
        Original → Selected
      </div>
    </>
  );
}
