import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { buildTripRequest, submitTrip, searchLocations, PlannerApiError } from "../src/lib/planner-api.ts";

import { partialResult } from "./fixtures/planner-results.ts";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

function form(overrides = {}) {
  const data = new FormData();
  const values = {
    origin: "Rome", origin_city_id: "/m/06c62", adults: "1", budget_flexibility_pct: "0",
    "destination_pref.mode": "fixed", "destination_pref.destination": "Lisbon", "destination_pref.city_id": "/m/04llb",
    "time_pref.mode": "exact_dates", "time_pref.start_date": "2027-05-10", "time_pref.end_date": "2027-05-15",
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("exact dates omit irrelevant and blank optional fields, retain a strict budget", () => {
  const request = buildTripRequest(form({
    budget_eur: "", "time_pref.month": "7", "time_pref.min_days": "3",
    "vibe.free_text": " ", "vibe.themes[0]": "", "vibe.pace": "",
  }));
  assert.deepEqual(request, {
    origin: "Rome", origin_city_id: "/m/06c62", adults: 1, budget_flexibility_pct: 0,
    destination_pref: { mode: "fixed", destination: "Lisbon", city_id: "/m/04llb" },
    time_pref: { mode: "exact_dates", start_date: "2027-05-10", end_date: "2027-05-15" },
  });
});

test("open destination sends no stale destination or arrival identifier", () => {
  const request = buildTripRequest(form({ "destination_pref.mode": "open", "destination_pref.airport_code": "LIS" }));
  assert.deepEqual(request.destination_pref, { mode: "open" });
});

test("flexible time modes send only their period and duration fields", () => {
  for (const mode of ["month", "season", "flexible_window"]) {
    const request = buildTripRequest(form({
      "time_pref.mode": mode, "time_pref.month": "5", "time_pref.season": "spring",
      "time_pref.min_days": "5", "time_pref.max_days": "7",
    }));
    assert.deepEqual(request.time_pref, {
      mode, min_days: 5, max_days: 7,
      ...(mode === "month" ? { month: 5 } : mode === "season" ? { season: "spring" } : {}),
    });
  }
});

test("vibe lists are arrays, empty entries are omitted, numeric inputs are numbers", () => {
  const request = buildTripRequest(form({ budget_eur: "900", "vibe.themes[0]": " food ", "vibe.themes[1]": "",
    "vibe.environments[0]": "coast", "vibe.free_text": " Slow mornings ", "vibe.pace": "slow" }));
  assert.equal(request.budget_eur, 900);
  assert.deepEqual(request.vibe, { themes: ["food"], environments: ["coast"], free_text: "Slow mornings", pace: "slow" });
});

test("unselected location text cannot trigger a proposal search", () => {
  assert.throws(() => buildTripRequest(form({ origin_city_id: "" })), /Choose your cities/);
  assert.throws(() => buildTripRequest(form({ "destination_pref.city_id": "" })), /Choose your cities/);
});

test("POST sends a structured request once and keeps partial offers without summaries", async () => {
  let calls = 0;
  const request = buildTripRequest(form());
  const result = partialResult;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.ok(url.endsWith("/proposals"));
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), request);
    return Response.json(result);
  };
  assert.deepEqual(await submitTrip(request), result);
  assert.equal(calls, 1);
});

test("HTTP 200 no-result responses are handled as public search messages", async () => {
  for (const code of ["NO_FLIGHTS_FOUND", "NO_HOTELS_FOUND", "NO_AFFORDABLE_PROPOSAL"]) {
    globalThis.fetch = async () => Response.json({ code, message: "No matching offers", issues: [], location_options: [] });
    await assert.rejects(submitTrip(buildTripRequest(form())), (error) => error instanceof PlannerApiError && error.details.code === code);
  }
});

test("HTTP errors retain public field issues and are never retried", async () => {
  for (const status of [422, 500, 502, 503, 504]) {
    let calls = 0;
    const issues = [{ location: ["body", "time_pref", "start_date"], message: "Invalid date", type: "value_error" }];
    globalThis.fetch = async () => { calls++; return Response.json({ code: "SEARCH_ERROR", message: "Search failed", issues }, { status }); };
    await assert.rejects(submitTrip(buildTripRequest(form())), (error) => {
      assert.ok(error instanceof PlannerApiError);
      assert.deepEqual(error.details.issues, issues);
      assert.equal(error.details.message, "Search failed");
      return true;
    });
    assert.equal(calls, 1);
  }
});

test("network errors are not retried", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new TypeError("Network unavailable"); };
  await assert.rejects(submitTrip(buildTripRequest(form())), TypeError);
  assert.equal(calls, 1);
});

test("location queries are encoded and carry the cancellation signal", async () => {
  const controller = new AbortController();
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith("/locations?q=New%20York"));
    assert.equal(options.signal, controller.signal);
    return Response.json({ locations: [] });
  };
  assert.deepEqual(await searchLocations("New York", controller.signal), []);
});
