import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const evidenceRoot=process.env.PLAN_B_EVIDENCE_DIR||'test-results/browser';
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1080 },
});
const page = await context.newPage();
const errors = [];
const results = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await fs.mkdir(`${evidenceRoot}/screenshots`, { recursive: true });
const shot = async (name) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  return page.screenshot({
    path: `${evidenceRoot}/screenshots/${name}.png`,
    fullPage: true,
  });
};
const click = async (name) => {
  if (
    name === "Apply selected plan" &&
    !(await page.getByRole("button", { name, exact: true }).count())
  )
    await page
      .getByRole("button", { name: "Review changes", exact: true })
      .last()
      .click();
  await page.getByRole("button", { name, exact: true }).last().click();
};
const saved = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("plan-b-v1")));
const compare = async () => {
  await click("Review my change");
  await click("Confirm & find alternatives");
  await page
    .getByRole("button", { name: "Select Keep Every Destination", exact: true })
    .waitFor();
};
try {
  await page.goto(process.env.PLAN_B_URL || "http://127.0.0.1:5173");
  await page.getByRole("heading", { name: /Plans change/ }).waitFor();
  await shot("01-landing");
  results.push("Landing without login");
  await click("Create My Journey");
  await page.getByLabel("Journey name").fill("Future field notes");
  await page.getByLabel("Start date", { exact: true }).fill("2027-06-01");
  await page.getByLabel("End date", { exact: true }).fill("2027-06-16");
  await page.getByLabel("Starting city", { exact: true }).fill("Lisbon");
  await page.getByLabel("Destination 2", { exact: true }).fill("Coimbra");
  await page.getByLabel("Final destination", { exact: true }).fill("Porto");
  await click("Add event");
  await page.getByLabel("Event name").fill("Evening with friends");
  await page.getByLabel("Event date").fill("2027-06-03");
  await shot("02-travel-profile");
  await click("Create My Journey");
  await page
    .getByRole("heading", { name: "Your journey, unfolding." })
    .waitFor();
  assert.equal(
    await page
      .getByRole("heading", { name: "An unexpected invitation." })
      .count(),
    0,
  );
  assert.equal((await saved()).journey.demo, false);
  assert.equal((await saved()).journey.events.length, 1);
  assert.equal((await saved()).journey.segments[0].constraint, "Flexible");
  await click("Map");
  await page
    .getByText("Map locations are not available for these cities yet.", {
      exact: true,
    })
    .waitFor();
  await shot("02b-unmapped-cities");
  await click("Timeline");
  await page
    .getByRole("button", { name: "Replan Journey", exact: true })
    .last()
    .click();
  await page.getByLabel("Number of nights").fill("1");
  await compare();
  await click("Apply selected plan");
  await click("Undo change");
  results.push(
    "Unknown coordinates do not block custom creation, timeline, replanning, apply or undo",
  );
  results.push(
    "Custom future journey with independent fixed event and no demo guidance",
  );
  await click("Plan B home");
  await click("Explore a Demo");
  await page
    .getByRole("heading", { name: "An unexpected invitation." })
    .waitFor();
  await shot("03-my-journey");
  assert.equal((await saved()).journey.reference, "2026-12-29");
  assert.ok(
    (await page.locator(".time-story").innerText()).includes(
      "20 nights left to explore",
    ),
  );
  await click("Map");
  await page.locator(".geographic-map").waitFor();
  assert.equal(await page.locator("[data-map-stop]").count(), 6);
  assert.equal(
    await page.locator('[data-map-stop="isfahan"]').getAttribute("data-status"),
    "Current",
  );
  assert.equal(
    await page
      .locator('[data-map-stop="tehran-return"]')
      .getAttribute("data-constraint"),
    "Locked",
  );
  await page.locator(".timeline .stop").nth(5).click();
  assert.equal(
    await page
      .locator('[data-map-stop="tehran-return"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.locator('[data-map-stop="tehran-start"]').click();
  assert.ok(
    (await page.locator(".detail-content").innerText()).includes(
      "Dec 18 – Dec 23",
    ),
  );
  await page.locator('[data-map-stop="isfahan"]').click();
  assert.equal(
    await page
      .locator(".timeline .stop")
      .nth(2)
      .getAttribute("class")
      .then((x) => x.includes("selected")),
    true,
  );
  await shot("03b-my-journey-map");
  await click("Timeline");
  results.push(
    "Real map visits preserve separate Tehran IDs, status and bidirectional timeline/detail selection",
  );
  await click("Let's find a Plan B");
  await page.getByRole("heading", { name: "What must stay" }).waitFor();
  await page
    .getByRole("heading", { name: "What you'd prefer to keep" })
    .waitFor();
  await page.getByRole("heading", { name: "What can change" }).waitFor();
  await shot("04-replan-journey");
  await page
    .getByText("Describe it in your own words", { exact: true })
    .click();
  await page
    .getByLabel("Describe your change")
    .fill("I want a slower travel pace.");
  await click("Review written request");
  await page.getByRole("alert").waitFor();
  await page
    .getByLabel("Describe your change")
    .fill("I want to stay in Isfahan for two more nights.");
  await click("Review written request");
  await page
    .getByLabel("Describe your change")
    .fill("I want to stay in Isfahan for three more nights.");
  assert.equal(await page.getByLabel("Number of nights").inputValue(), "3");
  assert.ok(
    (await page.locator(".request-summary").innerText()).includes("3 nights"),
  );
  await page.getByLabel("Describe your change").fill("Do not skip Isfahan.");
  assert.equal(
    await page
      .getByRole("button", { name: "Review my change", exact: true })
      .isDisabled(),
    true,
  );
  assert.ok(
    (await page.locator(".request-summary").innerText()).includes(
      "clarification",
    ),
  );
  await page.getByLabel("Number of nights").fill("2");
  assert.equal(
    await page
      .getByRole("button", { name: "Review my change", exact: true })
      .isDisabled(),
    false,
  );
  results.push(
    "Reliable text updates controls and live summary; ambiguous text is not inferred and structured edits recover",
  );
  await compare();
  await shot("05-compare-plans");
  assert.deepEqual(
    await page
      .locator("[data-stay-row]")
      .evaluateAll((rows) => rows.map((r) => r.dataset.stayRow)),
    ["isfahan", "yazd", "shiraz"],
  );
  await page.getByRole("button", { name: /Show unchanged stays/ }).click();
  assert.equal(await page.locator("[data-stay-row]").count(), 6);
  await page.getByRole("button", { name: /Hide unchanged stays/ }).click();
  await page.locator(".route-changes > summary").click();
  await page.locator(".route-changes .geographic-map").waitFor();
  const edges = async (type) =>
    page
      .locator('.route-changes [data-route="' + type + '"]')
      .evaluateAll((lines) => lines.map((l) => [l.dataset.from, l.dataset.to]));
  assert.deepEqual(await edges("original"), await edges("revised"));
  await shot("06-route-changes");
  await page
    .getByRole("button", { name: "Select Prioritize Slow Travel", exact: true })
    .click();
  await page
    .locator('.route-changes [data-map-stop="yazd"][data-removed="true"]')
    .waitFor();
  assert.ok(
    (await edges("revised")).some(
      (e) => e[0] === "isfahan" && e[1] === "shiraz",
    ),
  );
  assert.ok(!(await edges("revised")).some((e) => e.includes("yazd")));
  await page
    .getByRole("button", { name: "Select Keep Every Destination", exact: true })
    .click();
  await page.locator(".route-changes .geographic-map").waitFor();
  await page.locator(".route-changes > summary").click();
  await page
    .locator(".selected-plan-bar")
    .getByRole("button", { name: "Review changes", exact: true })
    .last()
    .click();
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "isfahan").departure,
    "2027-01-01",
  );
  await page.locator("#inspect-selected-plan").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `${evidenceRoot}/screenshots/07-detailed-diff.png`,
    fullPage: false,
  });
  await page
    .locator(".selected-plan-bar")
    .getByRole("button", { name: "Apply selected plan", exact: true })
    .waitFor();
  await page.screenshot({
    path: `${evidenceRoot}/screenshots/08-sticky-action-bar.png`,
    fullPage: false,
  });
  results.push(
    "Changed-union overview expands; route, Diff and sticky actions update from the selected candidate without artificial path changes",
  );
  assert.equal(await page.locator(".diff-panel > .diff-row").count(), 2);
  assert.equal(
    await page.locator(".unchanged-stays").getAttribute("open"),
    null,
  );
  await page.getByText("Show 4 unchanged stays", { exact: true }).click();
  assert.equal(await page.locator(".diff-panel .diff-row:visible").count(), 6);
  await page.getByText("Show 4 unchanged stays", { exact: true }).click();
  results.push(
    "Changed stays appear first; unchanged stays expand to the full itinerary",
  );
  const before = (await saved()).journey;
  await page
    .getByRole("button", { name: "Select Prioritize Slow Travel", exact: true })
    .click();
  assert.ok(
    await page.getByText("Removed from route", { exact: true }).count(),
  );
  assert.deepEqual((await saved()).journey, before);
  await page
    .getByRole("button", { name: "Select Balanced Adjustment", exact: true })
    .click();
  assert.ok(await page.getByText(/Shiraz is preferred/).count());
  results.push(
    "Real-time alternative diff, removed destinations and soft constraint disclosure",
  );
  await click("Cancel changes");
  assert.deepEqual((await saved()).journey, before);
  results.push("Cancel preserves source");
  await page
    .getByRole("button", { name: "Replan Journey", exact: true })
    .last()
    .click();
  await compare();
  await click("Apply selected plan");
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "isfahan").departure,
    "2027-01-03",
  );
  assert.ok((await saved()).undo);
  await page
    .getByRole("heading", { name: "Your new plan has been applied." })
    .waitFor();
  await shot("08-applied-change");
  await page.getByText("View changes", { exact: true }).click();
  assert.equal(
    await page.locator(".applied-details .diff-row:visible").count(),
    2,
  );
  await page.reload();
  await click("My Journey");
  assert.ok((await saved()).undo);
  await page
    .getByRole("heading", { name: "Your new plan has been applied." })
    .waitFor();
  await click("Undo Last Change");
  assert.deepEqual((await saved()).journey.segments, before.segments);
  results.push("Apply, refresh persistence and undo snapshot");
  await click("Reset Demo");
  await page
    .getByRole("button", { name: /Upcoming Flexible Stay Yazd/ })
    .click();
  await page.getByRole("radio", { name: /Dates are fixed/ }).check();
  await shot("10-stay-constraint");
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "yazd").constraint,
    "Locked",
  );
  await click("Reset Demo");
  await page
    .getByRole("button", { name: /Upcoming Flexible Stay Yazd/ })
    .click();
  await page.getByRole("radio", { name: /I'd love to keep it/ }).check();
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "yazd").constraint,
    "Preferred",
  );
  await page.getByRole("radio", { name: /Flexible Dates/ }).check();
  await click("Reset Demo");
  results.push("Future priority, lock, unlock and reset");
  await click("Let's find a Plan B");
  await compare();
  const other = await page.context().newPage();
  await other.goto(process.env.PLAN_B_URL || "http://127.0.0.1:5173");
  await other.getByRole("button", { name: "My Journey", exact: true }).click();
  await other
    .getByRole("button", { name: /Upcoming Flexible Stay Yazd/ })
    .click();
  await other.getByRole("radio", { name: /Dates are fixed/ }).check();
  await other.close();
  await click("Apply selected plan");
  await page
    .getByText(
      "Your journey changed in another tab or its reference date advanced. Review the current journey and generate fresh alternatives.",
      { exact: true },
    )
    .waitFor();
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "isfahan").departure,
    "2027-01-01",
  );
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "yazd").constraint,
    "Locked",
  );
  await click("Reset Demo");
  results.push(
    "A new lock in another tab invalidates existing candidate plans",
  );
  await click("Let's find a Plan B");
  await page.getByLabel("Number of nights").fill("50");
  await click("Review my change");
  await click("Confirm & find alternatives");
  await page
    .getByRole("heading", { name: "No feasible plan found." })
    .waitFor();
  await shot("06-conflict-state");
  assert.deepEqual((await saved()).journey.segments, before.segments);
  await click("Reduce requested extension");
  assert.equal(await page.getByLabel("Number of nights").inputValue(), "49");
  results.push("Conflict preserves source and actionable reduction");
  await click("Cancel changes");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("07-mobile-view");
  await click("Map");
  await page.locator(".geographic-map").waitFor();
  await page.locator('[data-map-list-id="tehran-return"]').click();
  assert.ok(
    (await page.locator(".detail-content").innerText()).includes(
      "Jan 13 – Jan 18",
    ),
  );
  await page.locator('[data-map-list-id="isfahan"]').click();
  await shot("11-mobile-map");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Timeline");
  results.push(
    "Mobile map has full-size stay selectors and keeps duplicate visit selection linked to details",
  );

  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .getByRole("button", { name: "Replan Journey", exact: true })
    .click();
  await compare();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await shot("09-mobile-compare");
  await page
    .locator(".selected-plan-bar")
    .getByRole("button", { name: "Review changes", exact: true })
    .click();
  assert.equal(
    (await saved()).journey.segments.find((s) => s.id === "isfahan").departure,
    "2027-01-01",
  );
  await page.waitForFunction(() => {
    const dock = document
      .querySelector(".selected-plan-bar")
      ?.getBoundingClientRect();
    const detail = document
      .querySelector("#inspect-selected-plan")
      ?.getBoundingClientRect();
    return (
      dock &&
      detail &&
      dock.top >= 0 &&
      dock.top < 20 &&
      detail.top >= dock.bottom &&
      detail.top < innerHeight * 0.75
    );
  });
  const dock = await page.locator(".selected-plan-bar").boundingBox();
  assert.ok(dock.y >= 0 && dock.height < 160);
  const inspect = await page.locator("#inspect-selected-plan").boundingBox();
  assert.ok(inspect.y >= dock.y + dock.height);
  await page.screenshot({
    path: `${evidenceRoot}/screenshots/12-mobile-sticky-actions.png`,
    fullPage: false,
  });
  results.push("Mobile journey and compare without horizontal overflow");
  await click("Apply selected plan");
  await click("Undo Last Change");
  results.push("Mobile apply and undo controls");
  await page.setViewportSize({ width: 1440, height: 1080 });
  for (let column = 0; column < 3; column++) {
    await click("Reset Demo");
    await click("Let's find a Plan B");
    await compare();
    const rows = await page
      .locator(".decision-table tbody tr[data-dimension]")
      .evaluateAll((rows) =>
        Object.fromEntries(
          rows.map((row) => [
            row.dataset.dimension,
            [...row.querySelectorAll("td")].slice(1).map((td) => td.innerText),
          ]),
        ),
      );
    await page.getByRole("button", { name: /Show unchanged stays/ }).click();
    const stayRows = await page
      .locator("[data-stay-row]")
      .evaluateAll((rows) =>
        Object.fromEntries(
          rows.map((row) => [
            row.dataset.stayRow,
            [...row.querySelectorAll("td")].map((td) => td.innerText),
          ]),
        ),
      );
    assert.ok(
      await page
        .getByText("All fixed commitments preserved.", { exact: true })
        .count(),
    );
    const source = (await saved()).journey;
    await page.locator(".decision-table thead button").nth(column).click();
    assert.equal(
      await page
        .locator(".decision-table thead button")
        .nth(column)
        .getAttribute("aria-pressed"),
      "true",
    );
    if (column > 0)
      await shot(column === 1 ? "05b-compare-slow" : "05c-compare-balanced");
    await click("Apply selected plan");
    const applied = (await saved()).journey;
    const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
    const changes = source.segments.map((before) => {
      const after = applied.segments.find((s) => s.id === before.id);
      return {
        before,
        after,
        delta:
          (after ? days(after.arrival, after.departure) : 0) -
          days(before.arrival, before.departure),
        changed:
          !after ||
          before.arrival !== after.arrival ||
          before.departure !== after.departure,
      };
    });
    assert.match(
      rows.kept[column],
      new RegExp(
        new Set(applied.segments.map((s) => s.city.toLowerCase())).size +
          " cities",
      ),
    );
    assert.ok(
      rows.kept[column].includes(applied.segments.length + " itinerary stays"),
    );
    assert.equal(
      rows.affected[column],
      changes.filter((c) => c.changed).length +
        " of " +
        source.segments.length +
        " stays",
    );
    for (const c of changes) {
      const cell = stayRows[c.before.id][column + 1];
      if (!c.after) {
        assert.ok(rows.removed[column].includes(c.before.city));
        assert.ok(cell.includes("Removed"));
        assert.ok(cell.includes("−" + Math.abs(c.delta)));
      } else {
        assert.ok(
          cell.includes(days(c.after.arrival, c.after.departure) + " nights"),
        );
        if (c.delta)
          assert.ok(
            cell.includes((c.delta > 0 ? "+" : "−") + Math.abs(c.delta)),
          );
      }
    }

    assert.equal(applied.end, source.end);
    assert.deepEqual(applied.events, source.events);
    for (const locked of source.segments.filter(
      (s) => s.constraint === "Locked",
    ))
      assert.deepEqual(
        applied.segments.find((s) => s.id === locked.id),
        locked,
      );
    await click("Undo change");
    assert.deepEqual((await saved()).journey.segments, source.segments);
  }
  results.push(
    "All comparison columns match the actually applied candidates: cities, stays, removals, deltas, affected stays and commitments",
  );
  await click("Reset Demo");
  await page.locator(".timeline .stop").nth(3).click();
  await page.getByRole("radio", { name: /I'd love to keep it/ }).check();
  await page.locator(".timeline .stop").nth(4).click();
  await page.getByRole("radio", { name: /Flexible Dates/ }).check();
  await page
    .getByRole("button", { name: "Replan Journey", exact: true })
    .last()
    .click();
  await page.getByLabel("Select destination").selectOption("isfahan");
  await compare();
  assert.ok(
    (
      await page.locator('[data-stay-row="yazd"] td').nth(1).innerText()
    ).includes("5 nights"),
  );
  assert.ok(
    (
      await page.locator('[data-stay-row="yazd"] td').nth(1).innerText()
    ).includes("Dates shifted"),
  );
  await page
    .getByRole("navigation", { name: "Replanning steps" })
    .getByRole("button", { name: "1 Request", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("navigation", { name: "Replanning steps" })
      .getByRole("button", { name: "2 Compare", exact: true })
      .isDisabled(),
    true,
  );
  await page.getByLabel("Number of nights").fill("1");
  await compare();
  assert.ok(
    (
      await page.locator('[data-stay-row="isfahan"] td').nth(1).innerText()
    ).includes("7 nights"),
  );
  results.push(
    "Date-only shifts remain visible; returning to Request invalidates old candidates and regenerates the new duration",
  );
  await click("Cancel changes");
  await click("Reset Demo");
  await page
    .getByRole("button", { name: /Upcoming Preferred Destination Shiraz/ })
    .click();
  await page.getByRole("radio", { name: /Dates are fixed/ }).check();
  await page
    .getByRole("button", { name: "Replan Journey", exact: true })
    .last()
    .click();
  await compare();
  assert.equal(await page.locator(".decision-table thead button").count(), 1);
  assert.equal(await page.locator('[data-dimension="kept"] td').count(), 2);
  await click("Cancel changes");
  await click("Reset Demo");
  results.push(
    "A single feasible candidate renders one real comparison column",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("plan-b-v1"));
    s.journey.reference = "2027-02-01";
    localStorage.setItem("plan-b-v1", JSON.stringify(s));
  });
  await page.reload();
  await click("Toggle navigation");
  await click("My Journey");
  assert.equal(
    await page
      .getByRole("button", { name: "Replan Journey", exact: true })
      .isDisabled(),
    true,
  );
  await page
    .getByRole("button", { name: /Completed Locked Stay Tehran/ })
    .first()
    .click();
  assert.equal(
    await page.getByRole("radio", { name: /Dates are fixed/ }).isDisabled(),
    true,
  );
  results.push("Ended journey disables replanning and historical editing");
  const fallbackContext = await browser.newContext();
  await fallbackContext.route("**/RouteMap-*.js", (route) => route.abort());
  const fallback = await fallbackContext.newPage();
  await fallback.goto(process.env.PLAN_B_URL || "http://127.0.0.1:5173");
  await fallback
    .getByRole("button", { name: "Explore a Demo", exact: true })
    .click();
  await fallback.getByRole("button", { name: "Map", exact: true }).click();
  await fallback
    .getByRole("heading", { name: "The map is unavailable.", exact: true })
    .waitFor();
  await fallback.getByRole("button", { name: "Timeline", exact: true }).click();
  await fallback
    .getByRole("button", { name: "Let's find a Plan B", exact: true })
    .click();
  await fallback
    .getByRole("button", { name: "Review my change", exact: true })
    .click();
  await fallback
    .getByRole("button", { name: "Confirm & find alternatives", exact: true })
    .click();
  if (
    !(await fallback
      .getByRole("button", { name: "Apply selected plan", exact: true })
      .count())
  )
    await fallback
      .getByRole("button", { name: "Review changes", exact: true })
      .last()
      .click();
  await fallback
    .getByRole("button", { name: "Apply selected plan", exact: true })
    .click();
  await fallback
    .getByRole("heading", { name: "Your new plan has been applied." })
    .waitFor();
  await fallback
    .getByRole("button", { name: "Undo change", exact: true })
    .click();
  await fallbackContext.close();
  results.push(
    "Intentionally blocked local map chunk falls back; timeline, replanning, apply and undo remain usable",
  );
  assert.deepEqual(errors, []);
  results.push("No browser console or page errors");
  await fs.writeFile(
    `${evidenceRoot}/browser-results.json`,
    JSON.stringify(
      {
        results,
        errors,
        screenshots: (await fs.readdir(`${evidenceRoot}/screenshots`)).filter((s) =>
          s.endsWith(".png"),
        ).length,
        baseUrl: process.env.PLAN_B_URL || "http://127.0.0.1:5173",
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({ passed: results.length, results, errors }, null, 2),
  );
} finally {
  await browser.close();
}
