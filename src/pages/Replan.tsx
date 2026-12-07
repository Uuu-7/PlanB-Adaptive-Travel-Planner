import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  GitBranch,
  LockKeyhole,
  CalendarDays,
  Leaf,
  UnlockKeyhole,
} from "lucide-react";
import type { Journey, Request } from "../core/types";
import { formatDate as fmt, nights } from "../core/dates";
import { parseRequest } from "../core/parser";
import { progress } from "../core/validator";
interface Props {
  journey: Journey;
  request: Request;
  setRequest: Dispatch<SetStateAction<Request>>;
  text: string;
  setText: (text: string) => void;
  review: boolean;
  setReview: (value: boolean) => void;
  onBuild: () => void;
  onCancel: () => void;
}
export default function Replan({
  journey: j,
  request,
  setRequest,
  text,
  setText,
  review,
  setReview,
  onBuild,
  onCancel,
}: Props) {
  const [parseError, setParseError] = useState("");
  const [usingText, setUsingText] = useState(false);
  const target = j.segments.find((s) => s.id === request.segmentId);
  const valid =
    !!target &&
    (!usingText || !parseError) &&
    (request.action === "skip" ||
      (Number.isInteger(request.nights) && request.nights > 0));
  function edit(patch: Partial<Request>) {
    setRequest({ ...request, ...patch });
    setReview(false);
    setUsingText(false);
    setParseError("");
  }
  function interpret(value: string, confirm = false) {
    setText(value);
    setUsingText(true);
    setReview(false);
    const result = parseRequest(value, j);
    setParseError(result.error || "");
    if (result.request) {
      setRequest({ ...result.request, pace: request.pace });
      if (confirm) setReview(true);
    }
  }
  const preferred = j.segments.filter(
    (s) => s.constraint === "Preferred" && s.departure > j.reference,
  );
  const flexible = j.segments.filter(
    (s) => s.constraint === "Flexible" && s.departure > j.reference,
  );
  const locked = j.segments.filter(
    (s) => s.constraint === "Locked" && s.departure > j.reference,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR THE UNEXPECTED</span>
          <h1>A change of plans.</h1>
          <p>Start with one change. Keep the things that matter in view.</p>
        </div>
        <button className="subtle" onClick={onCancel}>
          Cancel changes
        </button>
      </div>
      <div className="replan-grid">
        <section className="panel request-panel compact-request">
          <span className="eyebrow">YOUR CHANGE</span>
          <h2>What would you like to adjust?</h2>
          <label>
            Select destination
            <select
              value={request.segmentId}
              onChange={(e) => edit({ segmentId: e.target.value })}
            >
              <option value="">Choose a stay</option>
              {j.segments
                .filter((s) => s.departure > j.reference)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city} · {fmt(s.arrival)} – {fmt(s.departure)}
                    {s.constraint === "Locked" ? " · Locked" : ""}
                  </option>
                ))}
            </select>
          </label>
          <div className="form-row">
            <label>
              Select action
              <select
                value={request.action}
                onChange={(e) =>
                  edit({ action: e.target.value as Request["action"] })
                }
              >
                <option value="extend">Extend stay</option>
                <option value="shorten">Shorten stay</option>
                <option value="skip">Skip destination</option>
              </select>
            </label>
            {request.action !== "skip" && (
              <label>
                Number of nights
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={request.nights}
                  onChange={(e) => edit({ nights: Number(e.target.value) })}
                />
              </label>
            )}
          </div>
          <label>
            Travel preference
            <select
              value={request.pace || j.pace}
              onChange={(e) => edit({ pace: e.target.value })}
            >
              <option>Slow</option>
              <option>Balanced</option>
              <option>Fast</option>
            </select>
          </label>
          <details className="written-request">
            <summary>Describe it in your own words</summary>
            <p className="micro">
              Optional. Clear single-city requests update the controls above.
              Rule-based parsing, not an AI chat.
            </p>
            <label htmlFor="request-text">Describe your change</label>
            <textarea
              id="request-text"
              value={text}
              onChange={(e) => interpret(e.target.value)}
              placeholder="I want to stay in Isfahan for two more nights."
            />
            <div className="examples">
              {target &&
                [
                  `I want to stay in ${target.city} for two more nights.`,
                  `Skip ${target.city}.`,
                ].map((t) => (
                  <button key={t} onClick={() => interpret(t)}>
                    {t}
                  </button>
                ))}
            </div>
            <button className="subtle" onClick={() => interpret(text, true)}>
              Review written request
            </button>
            {parseError && (
              <p className="error" role="alert">
                {parseError} No change was inferred from this text. Edit the
                controls to use a structured request instead.
              </p>
            )}
          </details>
          <div className="request-review">
            <p>
              {valid ? (
                <>
                  Ready to review:{" "}
                  <strong>
                    {request.action === "skip"
                      ? "Skip"
                      : request.action === "extend"
                        ? "Extend"
                        : "Shorten"}{" "}
                    {target!.city}
                    {request.action !== "skip" &&
                      ` by ${request.nights} night${request.nights === 1 ? "" : "s"}`}
                    .
                  </strong>
                </>
              ) : (
                "Confirm one destination, action and valid number of nights."
              )}
            </p>
            <button
              className="button full"
              disabled={!valid}
              onClick={() => setReview(true)}
            >
              Review my change
            </button>
          </div>
        </section>
        <aside className="panel understanding live-constraints">
          <span className="eyebrow">
            <GitBranch size={19} /> YOUR CONSTRAINTS, IN VIEW
          </span>
          <h2>{review ? "Your requested change" : "A little room to move."}</h2>
          <p className="request-summary" aria-live="polite">
            {valid ? (
              <>
                {request.action === "skip"
                  ? "Skip"
                  : request.action === "extend"
                    ? "Extend your stay in"
                    : "Shorten your stay in"}{" "}
                <strong>{target!.city}</strong>
                {request.action !== "skip" &&
                  ` by ${request.nights} night${request.nights === 1 ? "" : "s"}`}
                .
                {usingText && (
                  <small> Understood from your written request.</small>
                )}
              </>
            ) : usingText ? (
              "Your written request needs clarification. No impact has been inferred."
            ) : (
              "Use the controls to define one change."
            )}
          </p>
          <section>
            <h3>
              <LockKeyhole size={17} /> What must stay
            </h3>
            <ul>
              <li>
                Journey dates: {fmt(j.start)} – {fmt(j.end)}
              </li>
              {j.segments
                .filter((s) => s.arrival < j.reference)
                .map((s) => (
                  <li key={s.id}>
                    {s.city} ·{" "}
                    {progress(s, j.reference) === "Completed"
                      ? `completed stay, ${fmt(s.arrival)} – ${fmt(s.departure)}`
                      : `${nights(s.arrival, j.reference)} elapsed nights, through ${fmt(j.reference)}`}
                  </li>
                ))}
              {locked.map((s) => (
                <li key={s.id}>
                  Locked {s.city}: {fmt(s.arrival)} – {fmt(s.departure)}
                </li>
              ))}
              {j.events.map((e) => (
                <li key={e.id}>
                  <CalendarDays size={13} /> {e.name}: {fmt(e.date)} ·{" "}
                  {j.segments.find((s) => s.id === e.segmentId)?.city}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3>
              <Leaf size={17} /> What you'd prefer to keep
            </h3>
            <ul>
              {preferred.map((s) => (
                <li key={s.id}>
                  {s.city} · {nights(s.arrival, s.departure)} nights ·{" "}
                  {fmt(s.arrival)} – {fmt(s.departure)}
                  {s.id === request.segmentId && request.action === "skip"
                    ? " · requested removal"
                    : ""}
                </li>
              ))}
              <li>
                {request.pace || j.pace} travel pace · minimum {j.minimum}{" "}
                nights per stay
              </li>
            </ul>
          </section>
          <section>
            <h3>
              <UnlockKeyhole size={17} /> What can change
            </h3>
            {flexible.length ? (
              <ul>
                {flexible.map((s) => (
                  <li
                    key={s.id}
                    className={
                      s.id === request.segmentId ? "request-target" : ""
                    }
                  >
                    {s.city} · {nights(s.arrival, s.departure)} nights
                    {progress(s, j.reference) === "Current"
                      ? " · future departure only"
                      : " · future stay"}
                    {s.id === request.segmentId ? " · requested change" : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No flexible future stays.</p>
            )}
            <p className="micro">
              Preferred destinations may also change, with trade-offs disclosed.
              Other affected stays are determined only after alternatives are
              generated. Fixed events must still fit.
            </p>
          </section>
          {review && valid ? (
            <>
              <button className="button full" onClick={onBuild}>
                Confirm & find alternatives
              </button>
              <p className="micro">
                Your current journey stays unchanged until you apply a plan.
              </p>
            </>
          ) : (
            <p className="micro">
              Review your change before generating alternatives. These are
              constraints, not predicted results.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
