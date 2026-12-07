import { useState } from "react";
import { Check } from "lucide-react";
import type { Journey, Plan, Segment } from "../core/types";
import {
  compareMetrics,
  overviewChanges,
  commonFacts,
  planValue,
} from "../core/comparison";
import { formatDate as fmt, nights } from "../core/dates";
export default function PlanOverview({
  journey: j,
  plans,
  chosen,
  onChoose,
}: {
  journey: Journey;
  plans: Plan[];
  chosen: string;
  onChoose: (id: string) => void;
}) {
  const [showUnchanged, setShowUnchanged] = useState(false);
  const columns = plans.map((plan) => ({
    plan,
    metrics: compareMetrics(j, plan.segments),
    value: planValue(j, plan.segments),
  }));
  const rows = overviewChanges(j, plans);
  const common = commonFacts(j, plans);
  const renderStay = (s: Segment) => (
    <tr key={s.id} data-stay-row={s.id} className="stay-comparison-row">
      <th scope="row">
        {s.city}
        {j.segments.filter((x) => x.city === s.city).length > 1 && (
          <small>{fmt(s.arrival)} arrival</small>
        )}
      </th>
      <td className="original-stay">{nights(s.arrival, s.departure)} nights</td>
      {columns.map(({ plan, metrics: m }) => {
        const c = m.changes.find((c) => c.before.id === s.id)!;
        return (
          <td key={plan.id} data-plan-id={plan.id}>
            <div className="stay-value">
              <strong>
                {c.after
                  ? `${nights(c.after.arrival, c.after.departure)} nights`
                  : "Removed"}
              </strong>
              {c.delta !== 0 && (
                <small className={c.delta > 0 ? "positive" : "negative"}>
                  ({c.delta > 0 ? "+" : "−"}
                  {Math.abs(c.delta)}
                  {c.removed ? " nights" : ""})
                </small>
              )}
            </div>
            {c.datesMoved && c.delta === 0 && (
              <small className="date-shift">Dates shifted</small>
            )}
          </td>
        );
      })}
    </tr>
  );
  return (
    <section
      className="plan-overview"
      id="compare-alternatives"
      aria-labelledby="overview-heading"
    >
      <div className="section-heading">
        <div>
          <span className="eyebrow">A DIFFERENT KIND OF JOURNEY</span>
          <h2 id="overview-heading">Compare alternatives</h2>
        </div>
        <span>
          {plans.length} feasible{" "}
          {plans.length === 1 ? "alternative" : "alternatives"}
        </span>
      </div>
      <p className="overview-help">
        Choose the trade-off that feels right. Only stays that change in at
        least one alternative are shown first.
      </p>
      <div
        className="comparison-scroll"
        role="region"
        aria-label="Plan comparison table"
        tabIndex={0}
      >
        <table className="decision-table polished-comparison">
          <caption className="sr-only">
            Stay durations and trade-offs compared against the original journey
          </caption>
          <colgroup>
            <col className="dimension-col" />
            <col className="original-col" />
            {plans.map((p) => (
              <col className="option-col" key={p.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Your journey</th>
              <th scope="col">Original</th>
              {columns.map(({ plan, value }, i) => (
                <th
                  scope="col"
                  key={plan.id}
                  className={chosen === plan.id ? "selected-column" : ""}
                >
                  <span className="eyebrow">
                    OPTION {String.fromCharCode(65 + i)}
                  </span>
                  <button
                    aria-pressed={chosen === plan.id}
                    onClick={() => onChoose(plan.id)}
                    aria-label={`Select ${plan.name}`}
                  >
                    <strong>{plan.name}</strong>
                    <span className="value-tag">{value.tag}</span>
                    <small>{value.description}</small>
                    <span className="plan-selection">
                      {chosen === plan.id
                        ? "✓ Selected plan"
                        : "Select this plan"}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr data-dimension="kept">
              <th scope="row">Destinations kept</th>
              <td className="original-stay">
                {
                  new Set(j.segments.map((s) => s.city.trim().toLowerCase()))
                    .size
                }{" "}
                cities<small>{j.segments.length} itinerary stays</small>
              </td>
              {columns.map(({ plan, metrics: m }) => (
                <td key={plan.id}>
                  <strong>{m.keptCities} cities</strong>
                  <small>{m.keptStays} itinerary stays</small>
                </td>
              ))}
            </tr>
            <tr data-dimension="removed">
              <th scope="row">Destinations removed</th>
              <td className="original-stay">None</td>
              {columns.map(({ plan, metrics: m }) => (
                <td key={plan.id}>
                  {m.removed.length
                    ? m.removed.map((c) => (
                        <span className="negative" key={c.before.id}>
                          {c.before.city} · {fmt(c.before.arrival)}
                        </span>
                      ))
                    : "None"}
                </td>
              ))}
            </tr>
            <tr className="comparison-section">
              <th colSpan={plans.length + 2}>Stay duration changes</th>
            </tr>
            {rows.changed.map(renderStay)}
            {rows.unchanged.length > 0 && (
              <tr className="comparison-disclosure">
                <td colSpan={plans.length + 2}>
                  <button
                    className="subtle"
                    aria-expanded={showUnchanged}
                    onClick={() => setShowUnchanged(!showUnchanged)}
                  >
                    {showUnchanged
                      ? "Hide unchanged stays"
                      : "Show unchanged stays"}{" "}
                    <span>({rows.unchanged.length})</span>
                  </button>
                </td>
              </tr>
            )}
            {showUnchanged && rows.unchanged.map(renderStay)}
            <tr data-dimension="affected">
              <th scope="row">
                Stays affected<small>Includes date shifts and removals</small>
              </th>
              <td className="original-stay">Reference</td>
              {columns.map(({ plan, metrics: m }) => (
                <td key={plan.id}>
                  {m.affected} of {j.segments.length} stays
                </td>
              ))}
            </tr>
            {!common.fixed && (
              <tr data-dimension="fixed">
                <th scope="row">Fixed arrangements preserved</th>
                <td>Reference</td>
                {columns.map(({ plan, metrics: m }) => (
                  <td key={plan.id}>
                    {m.fixed.allPreserved ? "All preserved" : "Needs review"}
                  </td>
                ))}
              </tr>
            )}
            {!common.total && (
              <tr>
                <th scope="row">Total nights</th>
                <td>{nights(j.start, j.end)}</td>
                {plans.map((p) => (
                  <td key={p.id}>
                    {p.segments.reduce(
                      (n, s) => n + nights(s.arrival, s.departure),
                      0,
                    )}
                  </td>
                ))}
              </tr>
            )}
            {!common.finalDate && (
              <tr>
                <th scope="row">Final departure</th>
                <td>{fmt(j.end)}</td>
                {plans.map((p) => (
                  <td key={p.id}>
                    {p.segments.at(-1)
                      ? fmt(p.segments.at(-1)!.departure)
                      : "Unavailable"}
                  </td>
                ))}
              </tr>
            )}
            <tr data-dimension="tradeoffs">
              <th scope="row">Main trade-offs</th>
              <td className="original-stay">Your starting point</td>
              {columns.map(({ plan }) => (
                <td key={plan.id}>
                  {plan.warnings.length ? (
                    <ul>
                      {plan.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  ) : (
                    "No additional stay-length or destination trade-offs identified."
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="common-facts" aria-label="Shared plan facts">
        {common.fixed && (
          <span>
            <Check size={15} /> All fixed commitments preserved.
          </span>
        )}
        {(common.total || common.finalDate) && (
          <span>
            {common.total && `${nights(j.start, j.end)} nights`}
            {common.total && common.finalDate ? " · " : ""}
            {common.finalDate ? "Final departure unchanged." : ""}
          </span>
        )}
      </div>
      <p className="micro">
        Cities count unique destinations; stays count individual visits.
        Repeated cities remain separate. Unlocked nights are not spare nights.
      </p>
    </section>
  );
}
