export default function ReplanSteps({
  stage,
  canCompare,
  onRequest,
  onCompare,
}: {
  stage: "request" | "compare" | "applied";
  canCompare: boolean;
  onRequest: () => void;
  onCompare: () => void;
}) {
  return (
    <nav className="replan-steps" aria-label="Replanning steps">
      <ol>
        <li>
          <button
            aria-current={stage === "request" ? "step" : undefined}
            onClick={onRequest}
          >
            <span>1</span> Request
          </button>
        </li>
        <li>
          <button
            disabled={!canCompare}
            aria-current={stage === "compare" ? "step" : undefined}
            onClick={onCompare}
          >
            <span>2</span> Compare
          </button>
        </li>
        <li>
          <span
            className={stage === "applied" ? "step-complete" : "step-pending"}
            aria-current={stage === "applied" ? "step" : undefined}
          >
            <span>{stage === "applied" ? "✓" : "3"}</span> Apply
          </span>
        </li>
      </ol>
      <p>
        {stage === "applied"
          ? "Applied to your journey. You can undo this change."
          : stage === "compare"
            ? "Preview only. Your journey changes only when you apply a plan."
            : "Define and confirm a change. Your journey stays untouched."}
      </p>
    </nav>
  );
}
