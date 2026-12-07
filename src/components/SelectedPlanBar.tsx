import type { Journey, Plan } from "../core/types";
import { compareMetrics } from "../core/comparison";
export default function SelectedPlanBar({
  journey,
  plan,
  reviewed,
  onReview,
  onApply,
}: {
  journey: Journey;
  plan: Plan;
  reviewed: boolean;
  onReview: () => void;
  onApply: () => void;
}) {
  const m = compareMetrics(journey, plan.segments);
  return (
    <aside className="selected-plan-bar" aria-label="Selected plan actions">
      <div>
        <span className="eyebrow">SELECTED PLAN</span>
        <strong>{plan.name}</strong>
        <p>
          {m.affected} affected {m.affected === 1 ? "stay" : "stays"} ·{" "}
          {m.fixed.allPreserved
            ? "All fixed arrangements preserved"
            : "Review fixed arrangements"}
        </p>
      </div>
      <div className="bar-actions">
        {reviewed && (
          <button className="subtle" onClick={onReview}>
            Review changes
          </button>
        )}
        <button className="button" onClick={reviewed ? onApply : onReview}>
          {reviewed ? "Apply selected plan" : "Review changes"}
        </button>
      </div>
    </aside>
  );
}
