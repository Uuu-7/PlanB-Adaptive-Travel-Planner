import type { Constraint } from "../core/types";
const options: { value: Constraint; label: string; description: string }[] = [
  {
    value: "Flexible",
    label: "Flexible",
    description: "Dates and duration can change if needed.",
  },
  {
    value: "Preferred",
    label: "I'd love to keep it",
    description: "Try to preserve this destination when replanning.",
  },
  {
    value: "Locked",
    label: "Dates are fixed",
    description: "Keep the arrival and departure dates unchanged.",
  },
];
export default function StayConstraint({
  value,
  disabled,
  onChange,
}: {
  value: Constraint;
  disabled: boolean;
  onChange: (value: Constraint) => void;
}) {
  return (
    <fieldset className="stay-choice" disabled={disabled}>
      <legend>Stay constraint</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={value === option.value ? "checked" : ""}
        >
          <input
            type="radio"
            name="stay-constraint"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            <strong>{option.label}</strong>
            <small>{option.description}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
