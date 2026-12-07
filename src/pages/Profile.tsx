import { useState } from "react";
import { Plus, X, ChevronUp, ChevronDown, Check } from "lucide-react";
import type { Journey, Segment } from "../core/types";
import { nights, addDays, today } from "../core/dates";
import { validate } from "../core/validator";
import { RouteArt } from "../components/RouteArt";
const interests = [
  "Local Culture",
  "History & Heritage",
  "Archaeology",
  "Nature",
  "Food",
  "Photography",
  "Social Experiences",
];
export default function Profile({
  onDemo,
  onCreate,
}: {
  onDemo: () => void;
  onCreate: (j: Journey) => void;
}) {
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [cities, setCities] = useState(["", "", ""]);
  const [pace, setPace] = useState("Balanced");
  const [minimum, setMinimum] = useState(3);
  const [chosen, setChosen] = useState<string[]>(["Local Culture"]);
  const [error, setError] = useState("");
  const [events, setEvents] = useState<
    { name: string; date: string; index: number }[]
  >([]);
  function create() {
    setError("");
    const total = nights(start, end);
    if (!name.trim() || !start || !end || cities.some((c) => !c.trim()))
      return setError("Enter a journey name, dates and every destination.");
    if (!Number.isFinite(total) || total < 1 || total > 365)
      return setError(
        "Choose an end date after the start date, within 365 nights.",
      );
    if (!Number.isInteger(minimum) || minimum < 1 || minimum > 60)
      return setError(
        "Preferred minimum stay must be a whole number from 1 to 60.",
      );
    if (total < cities.length || total < minimum * cities.length)
      return setError(
        "Your dates do not allow the preferred minimum stay in every city. Extend the journey, reduce the minimum, or remove a destination.",
      );
    let cursor = start;
    const segments = cities.map((city, i) => {
      const count =
        Math.floor(total / cities.length) + (i < total % cities.length ? 1 : 0);
      const s: Segment = {
        id: crypto.randomUUID(),
        city: city.trim(),
        arrival: cursor,
        departure: addDays(cursor, count),
        constraint: "Flexible",
      };
      cursor = s.departure;
      return s;
    });
    if (events.some((e) => !e.name.trim() || !e.date || !segments[e.index]))
      return setError(
        "Complete every fixed event, including its city and date.",
      );
    const j: Journey = {
      id: crypto.randomUUID(),
      name: name.trim(),
      start,
      end,
      reference: today(),
      demo: false,
      pace,
      minimum,
      interests: chosen,
      segments,
      revision: 0,
      events: events.map((e) => ({
        id: crypto.randomUUID(),
        name: e.name.trim(),
        date: e.date,
        segmentId: segments[e.index].id,
      })),
    };
    const errors = validate(j, segments);
    if (errors.length)
      return setError(
        "The initial stay allocation does not include a fixed event: " +
          errors.join(" ") +
          " Adjust destinations or dates.",
      );
    onCreate(j);
  }
  return (
    <main className="profile">
      <div className="profile-intro">
        <span className="eyebrow">START WITH WHAT MATTERS</span>
        <h1>
          A journey
          <br />
          to make <em>your own.</em>
        </h1>
        <p>
          Give your trip a little structure. Leave the rest open to possibility.
        </p>
        <RouteArt compact />
        <button className="button outline" onClick={onDemo}>
          Load Sample Journey
        </button>
        <p className="micro">Want to look around first? No form needed.</p>
      </div>
      <form
        className="panel profile-form"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <span className="eyebrow">YOUR TRAVEL PROFILE</span>
        <h2>The beginnings of a good journey.</h2>
        <label>
          Journey name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="A month of unexpected places"
            required
            maxLength={100}
          />
        </label>
        <div className="form-row">
          <label>
            Start date
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </label>
          <label>
            End date
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="section-heading">
          <h3>Planned destinations</h3>
          <button
            type="button"
            className="subtle"
            onClick={() => setCities([...cities, ""])}
          >
            <Plus size={16} /> Add city
          </button>
        </div>
        <p className="micro">
          In travel order. Dates are distributed evenly across your stays.
        </p>
        {cities.map((city, i) => (
          <div className="city-input" key={i}>
            <label>
              {i === 0
                ? "Starting city"
                : i === cities.length - 1
                  ? "Final destination"
                  : `Destination ${i + 1}`}
              <input
                value={city}
                placeholder={i === 0 ? "Where it begins" : "City name"}
                required
                onChange={(e) =>
                  setCities(
                    cities.map((c, k) => (k === i ? e.target.value : c)),
                  )
                }
              />
            </label>
            <button
              type="button"
              className="icon-button"
              aria-label={`Move destination ${i + 1} up`}
              disabled={i === 0 || events.length > 0}
              onClick={() => {
                const c = [...cities];
                [c[i - 1], c[i]] = [c[i], c[i - 1]];
                setCities(c);
              }}
            >
              <ChevronUp size={18} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`Move destination ${i + 1} down`}
              disabled={i === cities.length - 1 || events.length > 0}
              onClick={() => {
                const c = [...cities];
                [c[i + 1], c[i]] = [c[i], c[i + 1]];
                setCities(c);
              }}
            >
              <ChevronDown size={18} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove destination ${i + 1}`}
              disabled={cities.length <= 2 || events.length > 0}
              onClick={() => setCities(cities.filter((_, k) => k !== i))}
            >
              <X size={18} />
            </button>
          </div>
        ))}
        {events.length > 0 && (
          <p className="micro">
            Remove fixed events before reordering destinations to preserve their
            city links.
          </p>
        )}
        <div className="form-row">
          <label>
            Travel pace
            <select value={pace} onChange={(e) => setPace(e.target.value)}>
              <option>Slow</option>
              <option>Balanced</option>
              <option>Fast</option>
            </select>
          </label>
          <label>
            Preferred minimum stay
            <input
              type="number"
              min="1"
              max="60"
              value={minimum}
              onChange={(e) => setMinimum(Number(e.target.value))}
            />
          </label>
        </div>
        <h3>Travel interests</h3>
        <div className="interest-options">
          {interests.map((i) => (
            <button
              type="button"
              aria-pressed={chosen.includes(i)}
              className={chosen.includes(i) ? "picked" : ""}
              key={i}
              onClick={() =>
                setChosen(
                  chosen.includes(i)
                    ? chosen.filter((x) => x !== i)
                    : [...chosen, i],
                )
              }
            >
              {chosen.includes(i) && <Check size={14} />} {i}
            </button>
          ))}
        </div>
        <div className="section-heading">
          <h3>Fixed events</h3>
          <button
            type="button"
            className="subtle"
            onClick={() =>
              setEvents([...events, { name: "", date: "", index: 0 }])
            }
          >
            <Plus size={16} /> Add event
          </button>
        </div>
        <p className="micro">
          Be in a city on a particular date. This does not lock the entire stay.
        </p>
        {events.map((event, i) => (
          <fieldset key={i}>
            <legend>Fixed event {i + 1}</legend>
            <label>
              Event name
              <input
                value={event.name}
                onChange={(e) =>
                  setEvents(
                    events.map((v, k) =>
                      k === i ? { ...v, name: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <div className="form-row">
              <label>
                Event date
                <input
                  type="date"
                  value={event.date}
                  onChange={(e) =>
                    setEvents(
                      events.map((v, k) =>
                        k === i ? { ...v, date: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Event city
                <select
                  value={event.index}
                  onChange={(e) =>
                    setEvents(
                      events.map((v, k) =>
                        k === i ? { ...v, index: Number(e.target.value) } : v,
                      ),
                    )
                  }
                >
                  {cities.map((c, k) => (
                    <option key={k} value={k}>
                      {c || `Destination ${k + 1}`} · stay {k + 1}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="subtle"
              onClick={() => setEvents(events.filter((_, k) => k !== i))}
            >
              Remove event
            </button>
          </fieldset>
        ))}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button full" type="submit">
          Create My Journey
        </button>
        <p className="micro">
          Saved on this browser. No registration or live booking data.
        </p>
      </form>
    </main>
  );
}
