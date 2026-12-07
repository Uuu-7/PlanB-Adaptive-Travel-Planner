import { Check, RotateCcw } from "lucide-react";
import type { Journey } from "../core/types";
import { compareMetrics } from "../core/comparison";
import { formatDate as fmt } from "../core/dates";
import PlanDiff from "./PlanDiff";
export default function AppliedChange({
  before,
  journey,
  onUndo,
}: {
  before: Journey;
  journey: Journey;
  onUndo: () => void;
}) {
  const metrics = compareMetrics(before, journey.segments);
  if (before.id !== journey.id || !metrics.affected) return null;
  return (
    <section className="applied-change" aria-label="Applied plan summary">
      <div className="applied-heading">
        <div>
          <span className="eyebrow">
            <Check size={15} /> YOUR JOURNEY, UPDATED
          </span>
          <h2>Your new plan has been applied.</h2>
        </div>
        <button className="button outline" onClick={onUndo}>
          <RotateCcw size={16} /> Undo change
        </button>
      </div>
      <ul className="applied-deltas">
        {metrics.changes
          .filter((c) => c.changed)
          .map((c) => (
            <li key={c.before.id}>
              <strong>{c.before.city}</strong>
              <span
                className={
                  c.delta > 0 ? "positive" : c.delta < 0 ? "negative" : ""
                }
              >
                {c.removed
                  ? `Removed · −${Math.abs(c.delta)} nights`
                  : c.delta
                    ? `${c.delta > 0 ? "+" : ""}${c.delta} nights`
                    : "Dates shifted · nights unchanged"}
              </span>
            </li>
          ))}
      </ul>
      <p className="micro">
        Final departure: {fmt(before.end)} ·{" "}
        {metrics.fixed.finalDatePreserved ? "Preserved" : "Changed"}.{" "}
        {metrics.fixed.events.length
          ? `${metrics.fixed.events.filter((e) => e.preserved).length} of ${metrics.fixed.events.length} fixed events preserved.`
          : "No fixed events recorded."}{" "}
        Review external bookings on changed dates.
      </p>
      {metrics.fixed.locked
        .filter((s) => s.id === before.segments.at(-1)?.id)
        .map((s) => (
          <p className="micro" key={s.id}>
            Final locked stay: {s.city} · {fmt(s.arrival)} – {fmt(s.departure)}{" "}
            · {s.preserved ? "Preserved" : "Changed"}.
          </p>
        ))}
      <details className="applied-details">
        <summary>View changes</summary>
        <PlanDiff original={before} next={journey.segments} />
      </details>
    </section>
  );
}
