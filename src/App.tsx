import { useState } from "react";
import {
  GitBranch,
  Compass,
  LockKeyhole,
  UnlockKeyhole,
  Check,
  MapPin,
  RotateCcw,
  X,
  CalendarDays,
  Leaf,
  SlidersHorizontal,
  CircleAlert,
  Route,
  Menu,
} from "lucide-react";
import type { Journey, Request, Plan, Segment, Saved } from "./core/types";
import { sample } from "./core/sample";
import { formatDate as fmt, nights } from "./core/dates";
import { freedom, progress, validate } from "./core/validator";
import { generate } from "./core/engine";

import { readSaved, save } from "./core/storage";
import { RouteArt } from "./components/RouteArt";
import Profile from "./pages/Profile";
import Replan from "./pages/Replan";
import StayConstraint from "./components/StayConstraint";
import PlanOverview from "./components/PlanOverview";
import PlanDiff from "./components/PlanDiff";
import AppliedChange from "./components/AppliedChange";
import MapPanel from "./components/MapPanel";
import ReplanSteps from "./components/ReplanSteps";
import SelectedPlanBar from "./components/SelectedPlanBar";
import { stayChanges } from "./core/comparison";
type Page = "landing" | "profile" | "journey" | "replan" | "compare";
const range = (s: Segment) => `${fmt(s.arrival)} – ${fmt(s.departure)}`;
export default function App() {
  const [initial] = useState(readSaved);
  const [journey, setJourney] = useState<Journey | null>(
    initial?.journey || null,
  );
  const [undo, setUndo] = useState<Journey | null>(initial?.undo || null);
  const [page, setPage] = useState<Page>("landing");
  const [selected, setSelected] = useState("isfahan");
  const [notice, setNotice] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [chosen, setChosen] = useState("");
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [request, setRequest] = useState<Request>({
    segmentId: "isfahan",
    action: "extend",
    nights: 2,
  });
  const [text, setText] = useState(
    "I want to stay in Isfahan for two more nights.",
  );
  const [review, setReview] = useState(false);
  const [guided, setGuided] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [routeView, setRouteView] = useState<"timeline" | "map">("timeline");
  const [reviewedPlan, setReviewedPlan] = useState("");
  function invalidateCandidates() {
    setPlans([]);
    setChosen("");
    setReviewedPlan("");
  }
  function editRequest() {
    invalidateCandidates();
    setConflicts([]);
    setReview(false);
    setPage("replan");
  }
  function cancelChanges() {
    invalidateCandidates();
    setConflicts([]);
    setPage("journey");
  }
  function reviewChanges() {
    setReviewedPlan(chosen);
    requestAnimationFrame(() =>
      document
        .querySelector("#inspect-selected-plan")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  function persist(j: Journey, u: Journey | null) {
    setJourney(j);
    setUndo(u);
    if (!save({ version: 1, journey: j, undo: u } satisfies Saved))
      setNotice(
        "Your browser could not save this journey. Keep this tab open; changes will not survive a refresh.",
      );
  }
  function loadDemo() {
    invalidateCandidates();
    setRouteView("timeline");
    const j = sample();
    persist(j, null);
    setSelected("isfahan");
    setGuided(false);
    setPage("journey");
    setNotice("Sample journey loaded. All arrangements are fictional.");
  }
  function begin(prefill = false) {
    if (!journey) return;
    invalidateCandidates();
    const s =
      journey.segments.find(
        (s) =>
          s.id === (prefill ? "isfahan" : selected) &&
          s.departure > journey.reference &&
          s.constraint !== "Locked",
      ) ||
      journey.segments.find(
        (s) => s.departure > journey.reference && s.constraint !== "Locked",
      );
    setRequest({ segmentId: s?.id || "", action: "extend", nights: 2 });
    setText(prefill ? "I want to stay in Isfahan for two more nights." : "");
    setReview(false);
    setConflicts([]);
    setGuided(true);
    setPage("replan");
  }
  function updateConstraint(s: Segment, value: Segment["constraint"]) {
    if (!journey || progress(s, journey.reference) === "Completed") return;
    persist(
      {
        ...journey,
        revision: journey.revision + 1,
        segments: journey.segments.map((x) =>
          x.id === s.id ? { ...x, constraint: value } : x,
        ),
      },
      undo,
    );
    invalidateCandidates();
    setNotice(
      "Constraint updated. Any earlier plan previews must be generated again.",
    );
  }
  function build() {
    if (!journey) return;
    const result = generate(journey, request);
    setReviewedPlan("");
    setPlans(result.plans);
    setChosen(result.plans[0]?.id || "");
    setConflicts(result.conflicts);
    setPage("compare");
  }
  function apply() {
    if (!journey) return;
    const plan = plans.find((p) => p.id === chosen);
    if (!plan) return;
    const latest = readSaved();
    if (
      latest &&
      (latest.journey.id !== journey.id ||
        latest.journey.revision !== journey.revision ||
        latest.journey.reference !== journey.reference)
    ) {
      setJourney(latest.journey);
      setUndo(latest.undo);
      setConflicts([
        "Your journey changed in another tab or its reference date advanced. Review the current journey and generate fresh alternatives.",
      ]);
      return;
    }
    if (plan.sourceRevision !== journey.revision) {
      setConflicts([
        "Your constraints changed after these plans were generated. Edit your request and generate fresh alternatives.",
      ]);
      return;
    }
    const errors = validate(journey, plan.segments);
    if (errors.length) {
      setConflicts(errors);
      return;
    }
    persist(
      {
        ...journey,
        segments: plan.segments,
        pace: request.pace || journey.pace,
        revision: journey.revision + 1,
      },
      journey,
    );
    setSelected(request.segmentId);
    setPage("journey");
    setNotice(
      "Your Plan B is now your journey. Review affected bookings before travelling.",
    );
  }
  const j = journey;
  const current = j?.segments.find(
    (s) => progress(s, j.reference) === "Current",
  );
  const active =
    j?.segments.find((s) => s.id === selected) || current || j?.segments[0];
  const stats = j ? freedom(j) : null;
  const plan = plans.find((p) => p.id === chosen);
  const applied = !!(
    j &&
    undo &&
    undo.id === j.id &&
    stayChanges(undo, j.segments).some((c) => c.changed)
  );
  return (
    <>
      <header className="topbar">
        <button
          className="brand"
          onClick={() => setPage("landing")}
          aria-label="Plan B home"
        >
          <GitBranch size={27} />
          <span>
            Plan B<span className="brand-dot">.</span>
          </span>
        </button>
        <span className="brand-sub">ADAPTIVE TRAVEL PLANNER</span>
        <button
          className="menu-button icon-button"
          aria-label="Toggle navigation"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          <Menu />
        </button>
        <nav className={mobileMenu ? "show" : ""}>
          <button
            onClick={() => {
              setPage("landing");
              setMobileMenu(false);
            }}
          >
            The idea
          </button>
          {j && (
            <button
              onClick={() => {
                setPage("journey");
                setMobileMenu(false);
              }}
            >
              My Journey
            </button>
          )}
          <button
            className="button small outline"
            onClick={() => {
              setPage("profile");
              setMobileMenu(false);
            }}
          >
            Create a journey
          </button>
        </nav>
      </header>
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Dismiss message"
            onClick={() => setNotice("")}
          >
            <X size={17} />
          </button>
        </div>
      )}
      {page === "landing" && (
        <main className="landing">
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">
                <span className="tiny-line" /> FOR THE BEAUTIFULLY UNPLANNED
              </span>
              <h1>
                Plans change.
                <br />
                The journey
                <br />
                <em>goes on.</em>
              </h1>
              <p className="hero-description">
                An adaptive travel planner that helps you embrace the unexpected
                without starting over.
              </p>
              <div className="actions">
                <button className="button" onClick={loadDemo}>
                  Explore a Demo <Compass size={18} />
                </button>
                <button
                  className="button text-button"
                  onClick={() => setPage("profile")}
                >
                  Create My Journey
                </button>
              </div>
              <p className="micro">
                No account. No starting from scratch. Just possibilities.
              </p>
              {j && (
                <button className="resume" onClick={() => setPage("journey")}>
                  Continue {j.name}
                </button>
              )}
            </div>
            <div className="hero-visual">
              <RouteArt />
              <div className="art-label">
                <span>THE ROUTE CAN CHANGE.</span>
                <strong>The things that matter stay.</strong>
              </div>
              <div className="postcard">
                <MapPin size={17} />
                <span>Isfahan, a little longer.</span>
                <span className="positive">+2 nights</span>
              </div>
            </div>
          </section>
          <section className="values">
            <div>
              <LockKeyhole />
              <h3>Keep what matters.</h3>
              <p>Your fixed dates and important decisions stay protected.</p>
            </div>
            <div>
              <GitBranch />
              <h3>Change only what needs to change.</h3>
              <p>
                Make space for a new possibility, without rebuilding the whole
                trip.
              </p>
            </div>
            <div>
              <SlidersHorizontal />
              <h3>Understand every trade-off.</h3>
              <p>
                See what moves, what stays, and what each alternative means.
              </p>
            </div>
          </section>
          <footer>
            Plan B{" "}
            <span>
              Make room for the unexpected without losing what matters.
            </span>
            <span>Thoughtfully flexible.</span>
          </footer>
        </main>
      )}
      {page === "profile" && (
        <Profile
          onDemo={loadDemo}
          onCreate={(value) => {
            persist(value, null);
            setSelected(value.segments[0].id);
            setPage("journey");
            setNotice("Your journey is ready. Make it your own.");
          }}
        />
      )}
      {j && page !== "landing" && page !== "profile" && (
        <div className="workspace">
          <aside className="sidebar">
            <span className="eyebrow">YOUR FIELD NOTES</span>
            <h2>{j.name}</h2>
            <p>
              {fmt(j.start)}, {j.start.slice(0, 4)}
              <br />
              to {fmt(j.end)}, {j.end.slice(0, 4)}
            </p>
            <div className="sidebar-nav">
              <button
                className={page === "journey" ? "active" : ""}
                onClick={() => setPage("journey")}
              >
                <Route size={19} /> My Journey
              </button>
              <button
                className={
                  page === "replan" || page === "compare" ? "active" : ""
                }
                onClick={() => begin()}
              >
                <GitBranch size={19} /> Replan Journey
              </button>
            </div>
            <div className="reference">
              <CalendarDays size={18} />
              <div>
                <strong>{j.demo ? "SIMULATED DATE" : "REFERENCE DATE"}</strong>
                <p>
                  {fmt(j.reference)}, {j.reference.slice(0, 4)}
                </p>
                {j.demo && <small>Fictional demo scenario</small>}
              </div>
            </div>
            <div className="sidebar-bottom">
              <span className="eyebrow">TRAVEL YOUR WAY</span>
              <p>
                <Leaf size={16} /> {j.pace} travel · {j.minimum}-night
                preference
              </p>
              <div className="tags">
                {j.interests.map((i) => (
                  <span key={i}>{i}</span>
                ))}
              </div>
              <button
                className="subtle"
                disabled={!undo}
                onClick={() => {
                  if (undo) {
                    persist({ ...undo, revision: j.revision + 1 }, null);
                    setNotice(
                      "Last plan change undone. Your previous journey is restored.",
                    );
                    setPage("journey");
                  }
                }}
              >
                <RotateCcw size={16} /> Undo Last Change
              </button>
              {j.demo && (
                <button className="subtle" onClick={loadDemo}>
                  Reset Demo
                </button>
              )}
            </div>
          </aside>
          <main className="workspace-main">
            <div className="mobile-context">
              <strong>{j.name}</strong>
              <span>
                {j.demo ? "Simulated date" : "Reference date"}:{" "}
                {fmt(j.reference)}, {j.reference.slice(0, 4)}
              </span>
              <div>
                <button
                  className="subtle"
                  disabled={!undo}
                  onClick={() => {
                    if (undo) {
                      persist({ ...undo, revision: j.revision + 1 }, null);
                      setNotice("Last plan change undone.");
                      setPage("journey");
                    }
                  }}
                >
                  <RotateCcw size={15} /> Undo Last Change
                </button>
                {j.demo && (
                  <button className="subtle" onClick={loadDemo}>
                    Reset Demo
                  </button>
                )}
              </div>
            </div>
            {(page === "replan" ||
              page === "compare" ||
              (page === "journey" && applied)) && (
              <ReplanSteps
                stage={
                  page === "replan"
                    ? "request"
                    : page === "compare"
                      ? "compare"
                      : "applied"
                }
                canCompare={plans.length > 0 && page !== "journey"}
                onRequest={() => (page === "journey" ? begin() : editRequest())}
                onCompare={() => setPage("compare")}
              />
            )}
            {page === "journey" && (
              <>
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      A LITTLE STRUCTURE. A LOT OF POSSIBILITY.
                    </span>
                    <h1>Your journey, unfolding.</h1>
                    <p>
                      {current
                        ? `Right now in ${current.city}. Leave room for what comes next.`
                        : j.reference >= j.end
                          ? "A journey completed. Your memories stay; elapsed plans cannot change."
                          : "Your journey is ahead of you. There is still room to explore."}
                    </p>
                  </div>
                  <button
                    className="button"
                    onClick={() => begin()}
                    disabled={j.reference >= j.end}
                  >
                    Replan Journey <GitBranch size={17} />
                  </button>
                </div>
                {undo && (
                  <AppliedChange
                    before={undo}
                    journey={j}
                    onUndo={() => {
                      persist({ ...undo, revision: j.revision + 1 }, null);
                      setNotice(
                        "Last plan change undone. Your previous journey is restored.",
                      );
                    }}
                  />
                )}
                <section className="freedom">
                  <div className="time-story">
                    <strong>{stats!.remaining} nights left to explore</strong>
                    <p>A little structure, with room for what comes next.</p>
                  </div>
                  <div className="metrics supporting-metrics">
                    {[
                      ["Total journey duration", stats!.total],
                      ["Elapsed nights", stats!.elapsed],
                      ["Locked future nights", stats!.locked],
                      ["Unlocked future nights", stats!.unlocked],
                    ].map(([label, n]) => (
                      <div key={label}>
                        <strong>{n}</strong>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                  <div
                    className="progress-bar"
                    aria-label={`${stats!.elapsed} elapsed, ${stats!.locked} locked future and ${stats!.unlocked} unlocked future nights`}
                  >
                    <span
                      className="elapsed"
                      style={{
                        width: (stats!.elapsed / stats!.total) * 100 + "%",
                      }}
                    />
                    <span
                      className="locked"
                      style={{
                        width: (stats!.locked / stats!.total) * 100 + "%",
                      }}
                    />
                    <span
                      className="unlocked"
                      style={{
                        width: (stats!.unlocked / stats!.total) * 100 + "%",
                      }}
                    />
                  </div>
                  <div className="time-legend">
                    <span>
                      <i className="elapsed" /> Elapsed nights
                    </span>
                    <span>
                      <i className="locked" /> Locked future nights
                    </span>
                    <span>
                      <i className="unlocked" /> Unlocked future nights
                    </span>
                  </div>
                  <p className="micro">
                    Unlocked nights may still be needed for events, elapsed
                    stays and your travel preferences. They are not spare
                    nights.
                  </p>
                </section>
                {j.demo && !guided && (
                  <section className="scenario">
                    <span className="scenario-icon">
                      <Compass size={26} />
                    </span>
                    <div>
                      <span className="eyebrow">A CHANGE WORTH MAKING</span>
                      <h3>An unexpected invitation.</h3>
                      <p>
                        You've met some local friends in Isfahan and would love
                        to stay two more nights. What happens to the rest of
                        your journey?
                      </p>
                    </div>
                    <button
                      className="button outline"
                      onClick={() => begin(true)}
                    >
                      Let's find a Plan B
                    </button>
                  </section>
                )}
                <div className="journey-columns">
                  <section className="timeline-section">
                    <div className="section-heading">
                      <h2>The route</h2>
                      <div
                        className="route-view-toggle"
                        role="group"
                        aria-label="Route view"
                      >
                        <button
                          aria-pressed={routeView === "timeline"}
                          onClick={() => setRouteView("timeline")}
                        >
                          Timeline
                        </button>
                        <button
                          aria-pressed={routeView === "map"}
                          onClick={() => setRouteView("map")}
                        >
                          Map
                        </button>
                      </div>
                      <span>
                        {j.segments.length} stays · {stats!.total} nights
                      </span>
                    </div>
                    {routeView === "map" && (
                      <MapPanel
                        journey={j}
                        selectedId={active?.id}
                        onSelect={setSelected}
                        showList={true}
                      />
                    )}
                    <div className="timeline">
                      {j.segments.map((s, i) => {
                        const status = progress(s, j.reference);
                        return (
                          <button
                            key={s.id}
                            className={`stop ${active?.id === s.id ? "selected" : ""} ${status.toLowerCase()}`}
                            onClick={() => setSelected(s.id)}
                          >
                            <span className="stop-marker">
                              {status === "Completed" ? (
                                <Check size={14} />
                              ) : (
                                <span>{String(i + 1).padStart(2, "0")}</span>
                              )}
                            </span>
                            <div className="stop-body">
                              <div className="stop-top">
                                <span className="status">
                                  {status === "Current" && <MapPin size={13} />}{" "}
                                  {status}
                                </span>
                                <span className="constraint">
                                  {s.constraint === "Locked" ? (
                                    <LockKeyhole size={13} />
                                  ) : s.constraint === "Preferred" ? (
                                    <Leaf size={13} />
                                  ) : (
                                    <UnlockKeyhole size={13} />
                                  )}{" "}
                                  {s.constraint === "Locked"
                                    ? "Locked Stay"
                                    : s.constraint === "Preferred"
                                      ? "Preferred Destination"
                                      : "Flexible Stay"}
                                </span>
                              </div>
                              <h3>
                                {s.city}
                                <span>
                                  {nights(s.arrival, s.departure)}{" "}
                                  <small>nights</small>
                                </span>
                              </h3>
                              <p>{range(s)}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="micro">
                      {j.demo
                        ? "Illustrative journey. Fictional arrangements, not verified travel advice."
                        : "Your dates and arrangements are stored in this browser."}
                    </p>
                  </section>
                  {active && (
                    <aside className="detail">
                      <div className="detail-art">
                        <RouteArt compact />
                        <span>{active.city}</span>
                      </div>
                      <div className="detail-content">
                        <span className="eyebrow">DESTINATION NOTES</span>
                        <h2>{active.city}</h2>
                        <p>
                          {range(active)} ·{" "}
                          {nights(active.arrival, active.departure)} nights
                        </p>
                        <div className="status-line">
                          <MapPin size={16} /> {progress(active, j.reference)}
                        </div>
                        <StayConstraint
                          value={active.constraint}
                          disabled={
                            progress(active, j.reference) === "Completed"
                          }
                          onChange={(value) => updateConstraint(active, value)}
                        />
                        <p className="micro">
                          {progress(active, j.reference) === "Completed"
                            ? "This stay has already happened and cannot be edited."
                            : active.constraint === "Locked"
                              ? "Arrival and departure are protected. Unlock explicitly to allow changes."
                              : "Priority is a preference. Fixed events are checked separately."}
                        </p>
                        <div className="commitment-list">
                          <h4>Fixed events</h4>
                          {j.events
                            .filter((e) => e.segmentId === active.id)
                            .map((e) => (
                              <p key={e.id}>
                                <CalendarDays size={15} />
                                <span>
                                  {e.name}
                                  <br />
                                  <strong>{fmt(e.date)}</strong>
                                </span>
                              </p>
                            ))}
                          {!j.events.some((e) => e.segmentId === active.id) && (
                            <p className="micro">
                              No fixed events in this stay.
                            </p>
                          )}
                        </div>
                        <button
                          className="button outline full"
                          disabled={
                            progress(active, j.reference) === "Completed" ||
                            active.constraint === "Locked"
                          }
                          onClick={() => begin()}
                        >
                          Adjust this stay
                        </button>
                      </div>
                    </aside>
                  )}
                </div>
              </>
            )}
            {page === "replan" && (
              <Replan
                journey={j}
                request={request}
                setRequest={(value) => {
                  invalidateCandidates();
                  setRequest(value);
                }}
                text={text}
                setText={setText}
                review={review}
                setReview={setReview}
                onBuild={build}
                onCancel={cancelChanges}
              />
            )}
            {page === "compare" && (
              <>
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      DIFFERENT ROUTES. YOUR DECISION.
                    </span>
                    <h1>
                      {conflicts.length
                        ? "Some things cannot move."
                        : "Find your kind of Plan B."}
                    </h1>
                    <p>
                      {conflicts.length
                        ? "Your original journey is unchanged. Let’s find a smaller change."
                        : "See exactly what changes before making it yours."}
                    </p>
                  </div>
                  <button className="subtle" onClick={cancelChanges}>
                    Cancel changes
                  </button>
                </div>
                {conflicts.length ? (
                  <section className="conflict panel">
                    <CircleAlert size={36} />
                    <h2>No feasible plan found.</h2>
                    <p>
                      The requested change cannot satisfy the current protected
                      dates and stays.
                    </p>
                    <ul>
                      {conflicts.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                    <div className="protected">
                      <h4>Protected arrangements</h4>
                      {j.segments
                        .filter(
                          (s) =>
                            s.constraint === "Locked" &&
                            s.departure > j.reference,
                        )
                        .map((s) => (
                          <p key={s.id}>
                            <LockKeyhole size={16} /> {s.city} · {range(s)}
                          </p>
                        ))}
                      {j.events.map((e) => (
                        <p key={e.id}>
                          <CalendarDays size={16} /> {e.name} · {fmt(e.date)}
                        </p>
                      ))}
                    </div>
                    <p>
                      Reduce the requested nights, review future stays, or
                      explicitly edit a lock. We never release constraints
                      automatically.
                    </p>
                    <div className="actions wrap">
                      <button
                        className="button"
                        onClick={() => {
                          invalidateCandidates();
                          setRequest({
                            ...request,
                            nights: Math.max(1, request.nights - 1),
                          });
                          setReview(true);
                          setPage("replan");
                        }}
                      >
                        Reduce requested extension
                      </button>
                      <button
                        className="button outline"
                        onClick={() => setPage("journey")}
                      >
                        Review flexible destinations
                      </button>
                      <button
                        className="button outline"
                        onClick={() => {
                          setSelected(
                            j.segments.find(
                              (s) =>
                                s.constraint === "Locked" &&
                                s.departure > j.reference,
                            )?.id || selected,
                          );
                          setPage("journey");
                        }}
                      >
                        Review locked commitments
                      </button>
                      <button className="subtle" onClick={editRequest}>
                        Edit request
                      </button>
                    </div>
                    <p className="micro">
                      No changes have been applied to your original journey.
                    </p>
                  </section>
                ) : (
                  plan && (
                    <>
                      <SelectedPlanBar
                        journey={j}
                        plan={plan}
                        reviewed={reviewedPlan === plan.id}
                        onReview={reviewChanges}
                        onApply={apply}
                      />

                      <PlanOverview
                        journey={j}
                        plans={plans}
                        chosen={chosen}
                        onChoose={(id) => {
                          setChosen(id);
                          setReviewedPlan("");
                        }}
                      />
                      <details className="route-changes">
                        <summary>
                          Route Changes{" "}
                          <span>
                            See how the visit order and stay lengths compare
                          </span>
                        </summary>
                        <MapPanel
                          key={plan.id}
                          journey={j}
                          next={plan.segments}
                        />
                      </details>
                      <div
                        className="inspection-heading"
                        id="inspect-selected-plan"
                      >
                        <span className="eyebrow">
                          LOOK CLOSER BEFORE YOU COMMIT
                        </span>
                        <h2>Inspect selected plan</h2>
                        <p>{plan.name}</p>
                      </div>
                      <div className="comparison-grid">
                        <section className="panel diff-panel">
                          <div className="section-heading">
                            <h2>Every change, in the open.</h2>
                            <span>Original → Selected</span>
                          </div>
                          <PlanDiff
                            key={plan.id}
                            original={j}
                            next={plan.segments}
                          />
                        </section>
                        <aside className="panel tradeoffs">
                          <span className="eyebrow">
                            WHAT THIS MEANS FOR YOU
                          </span>
                          <h2>{plan.name}</h2>
                          <h4>The benefit</h4>
                          <p>{plan.benefits}</p>
                          <h4>Trade-offs & soft constraints</h4>
                          {plan.warnings.length ? (
                            <ul>
                              {plan.warnings.map((w) => (
                                <li key={w}>{w}</li>
                              ))}
                            </ul>
                          ) : (
                            <p>
                              No stay-length or destination preferences are
                              changed beyond your request.
                            </p>
                          )}
                          <h4>Fixed arrangements preserved</h4>
                          {j.events.map((e) => (
                            <p key={e.id}>
                              <Check size={15} /> {e.name} · {fmt(e.date)}
                            </p>
                          ))}
                          {j.segments
                            .filter((s) => s.constraint === "Locked")
                            .map((s) => (
                              <p key={s.id}>
                                <LockKeyhole size={14} /> {s.city} · {range(s)}
                              </p>
                            ))}
                          <h4>Before you commit</h4>
                          <p>
                            Reconfirm any accommodation, transport or activities
                            on changed dates. Plan B does not check or update
                            external bookings.
                          </p>

                          <button className="subtle full" onClick={editRequest}>
                            Edit request
                          </button>
                          <button
                            className="subtle full"
                            onClick={() =>
                              document
                                .querySelector("#compare-alternatives")
                                ?.scrollIntoView({ behavior: "smooth" })
                            }
                          >
                            Compare alternatives
                          </button>
                          <p className="micro">
                            You can undo your last applied plan.
                          </p>
                        </aside>
                      </div>
                    </>
                  )
                )}
              </>
            )}
          </main>
        </div>
      )}
    </>
  );
}
