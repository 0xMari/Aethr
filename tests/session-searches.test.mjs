import { test } from "node:test";
import assert from "node:assert/strict";
import { createSearchSession, draftList, MAX_SAVED_SEARCHES, requestToDraft, SEARCH_SESSION_KEY, searchRequestKey } from "../src/lib/session-searches.ts";
import { buildTripRequest } from "../src/lib/planner-api.ts";
import { completeResult, partialResult } from "./fixtures/planner-results.ts";

function memoryStorage() {
  const values = new Map();
  return { values, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}
function request(overrides = {}) {
  return {
    origin: "Milan", origin_city_id: "/m/mock_milan", adults: 2, budget_eur: 1000, budget_flexibility_pct: 0,
    destination_pref: { mode: "open" }, time_pref: { mode: "flexible_window", min_days: 5, max_days: 7 },
    vibe: { free_text: "Nature and good food", themes: ["food", "walks"], environments: ["coast"], pace: "balanced" },
    ...overrides,
  };
}
const outcome = () => ({ kind: "results", result: structuredClone(completeResult) });

test("completed searches survive a new store instance and omit diagnostic trace", () => {
  const storage = memoryStorage();
  const first = createSearchSession(() => storage);
  const response = outcome();
  response.result.trace = { events: [{ private: "PRIVATE_TRACE" }] };
  const saved = first.remember(request(), response);
  const reloaded = createSearchSession(() => storage);
  reloaded.hydrate();
  assert.equal(reloaded.getSnapshot().entries.length, 1);
  assert.deepEqual(reloaded.find(request()), saved);
  assert.equal(storage.values.get(SEARCH_SESSION_KEY).includes("PRIVATE_TRACE"), false);
  assert.equal(reloaded.getSnapshot().storageIssue, "");
});
test("cache matching ignores object key order but respects every trip preference", () => {
  const original = request();
  const reordered = Object.fromEntries(Object.entries(original).reverse());
  reordered.time_pref = { max_days: 7, min_days: 5, mode: "flexible_window" };
  assert.equal(searchRequestKey(original), searchRequestKey(reordered));
  for (const changed of [request({ adults: 1 }), request({ budget_eur: 1100 }), request({ budget_flexibility_pct: 20 }), request({ vibe: { ...original.vibe, pace: "slow" } })]) {
    assert.notEqual(searchRequestKey(original), searchRequestKey(changed));
  }
});
test("all period and destination modes restore exactly to an API-valid draft", () => {
  for (const time_pref of [
    { mode: "exact_dates", start_date: "2027-05-10", end_date: "2027-05-14" },
    { mode: "month", month: 5, min_days: 4, max_days: 6 },
    { mode: "season", season: "winter", min_days: 4 },
    { mode: "flexible_window", max_days: 7 },
  ]) {
    for (const destination_pref of [{ mode: "open" }, { mode: "fixed", destination: "Lisbon", city_id: "/m/mock_lisbon", airport_code: "LIS" }]) {
      const original = request({ time_pref, destination_pref, origin_airport_code: "MXP" });
      const draft = requestToDraft(original);
      const form = new FormData();
      for (const [key, value] of Object.entries(draft)) form.set(key, value);
      assert.deepEqual(buildTripRequest(form), original);
      assert.deepEqual(draftList(draft, "vibe.themes"), ["food", "walks"]);
    }
  }
});
test("restoring omitted optional fields does not invent a budget or vibe", () => {
  const original = request(); delete original.vibe; delete original.budget_eur;
  const form = new FormData();
  for (const [key, value] of Object.entries(requestToDraft(original))) form.set(key, value);
  assert.deepEqual(buildTripRequest(form), original);
});
test("repeated identical inputs occupy one history entry", () => {
  const store = createSearchSession(() => memoryStorage());
  const first = store.remember(request(), outcome());
  const second = store.remember(request(), outcome());
  assert.equal(store.getSnapshot().entries.length, 1);
  assert.equal(first.id, second.id);
});
test("different searches retain independent snapshots of the offers", () => {
  const store = createSearchSession(() => memoryStorage());
  const response = outcome();
  const old = store.remember(request(), response);
  response.result.proposals[0].hotel.name = "Changed after saving";
  store.remember(request({ budget_eur: 1200 }), response);
  assert.equal(store.find(request()).id, old.id);
  assert.notEqual(store.find(request()).outcome.result.proposals[0].hotel.name, "Changed after saving");
  assert.equal(store.getSnapshot().entries.length, 2);
});
test("partial and no-offer responses are retained; provider failures are rejected", () => {
  const storage = memoryStorage();
  const store = createSearchSession(() => storage);
  store.remember(request(), { kind: "results", result: partialResult });
  store.remember(request({ budget_eur: 200 }), { kind: "empty", code: "NO_AFFORDABLE_PROPOSAL", message: "No combinations fit the budget." });
  assert.equal(store.find(request()).outcome.result.search_status, "partial");
  assert.equal(store.find(request({ budget_eur: 200 })).outcome.kind, "empty");
  assert.throws(() => store.remember(request({ budget_eur: 201 }), { kind: "empty", code: "LLM_PROVIDER_ERROR", message: "Unavailable" }));
  const reloaded = createSearchSession(() => storage); reloaded.hydrate();
  assert.equal(reloaded.getSnapshot().entries.length, 2);
});
test("history keeps the latest twenty distinct inputs", () => {
  const store = createSearchSession(() => memoryStorage());
  for (let i = 0; i < MAX_SAVED_SEARCHES + 3; i++) store.remember(request({ budget_eur: 1000 + i }), outcome());
  assert.equal(store.getSnapshot().entries.length, MAX_SAVED_SEARCHES);
  assert.equal(store.getSnapshot().entries[0].request.budget_eur, 1022);
  assert.equal(store.find(request({ budget_eur: 1000 })), undefined);
});
test("unavailable or full storage keeps results in memory and reports the limitation", () => {
  const blocked = createSearchSession(() => { throw new Error("SecurityError"); });
  blocked.remember(request(), outcome());
  assert.equal(blocked.getSnapshot().entries.length, 1);
  assert.ok(blocked.getSnapshot().storageIssue);
  const full = createSearchSession(() => ({ getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } }));
  full.remember(request(), outcome());
  assert.ok(full.find(request()));
  assert.match(full.getSnapshot().storageIssue, /refresh/);
});
test("corrupt cache data cannot break history hydration", () => {
  for (const raw of ["{bad json", JSON.stringify({ version: 99, entries: [] }), JSON.stringify({ version: 1, entries: [{ id: "bad" }] })]) {
    const storage = memoryStorage(); storage.setItem(SEARCH_SESSION_KEY, raw);
    const store = createSearchSession(() => storage); store.hydrate();
    assert.equal(store.getSnapshot().ready, true);
    assert.equal(store.getSnapshot().entries.length, 0);
    assert.ok(store.getSnapshot().storageIssue);
  }
});
test("invalid restored offers are skipped while other searches remain available", () => {
  const storage = memoryStorage(), first = createSearchSession(() => storage);
  first.remember(request(), outcome()); first.remember(request({ budget_eur: 1100 }), outcome());
  const envelope = JSON.parse(storage.getItem(SEARCH_SESSION_KEY));
  envelope.entries[0].outcome.result.proposals[0].hotel.details.description = { malformed: true };
  storage.setItem(SEARCH_SESSION_KEY, JSON.stringify(envelope));
  const second = createSearchSession(() => storage); second.hydrate();
  assert.equal(second.getSnapshot().entries.length, 1);
  assert.ok(second.find(request()));
  assert.ok(second.getSnapshot().storageIssue);
});
test("removal and clearing persist without touching unrelated session data", () => {
  const storage = memoryStorage(); storage.setItem("unrelated", "keep");
  const store = createSearchSession(() => storage);
  const first = store.remember(request(), outcome()); store.remember(request({ budget_eur: 1100 }), outcome());
  store.remove(first.id);
  assert.equal(store.find(request()), undefined);
  assert.equal(JSON.parse(storage.getItem(SEARCH_SESSION_KEY)).entries.length, 1);
  store.clear();
  assert.equal(JSON.parse(storage.getItem(SEARCH_SESSION_KEY)).entries.length, 0);
  assert.equal(storage.getItem("unrelated"), "keep");
});
