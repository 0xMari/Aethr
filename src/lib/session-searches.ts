import type { SearchResult, TripRequest } from "./planner-api";

export const SEARCH_SESSION_KEY = "aethr.searches.v1";
export const MAX_SAVED_SEARCHES = 20;
export const EMPTY_SEARCH_CODES = ["NO_FLIGHTS_FOUND", "NO_HOTELS_FOUND", "NO_AFFORDABLE_PROPOSAL"] as const;
export type SearchOutcome = { kind: "results"; result: SearchResult } | { kind: "empty"; code: string; message: string };
export interface SavedSearch { id: string; savedAt: string; request: TripRequest; outcome: SearchOutcome }
export interface SearchSessionSnapshot { entries: SavedSearch[]; ready: boolean; storageIssue: string }
interface SessionStorage { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void }
export const EMPTY_SEARCH_SESSION: SearchSessionSnapshot = { entries: [], ready: false, storageIssue: "" };

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string";
const number = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const integer = (value: unknown): value is number => number(value) && Number.isSafeInteger(value);
const list = (value: unknown): value is string[] => Array.isArray(value) && value.every(text);
const maybeText = (value: unknown) => value == null || text(value);
const maybeNumber = (value: unknown) => value == null || number(value);
const price = (value: unknown) => text(value) && value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
const cityId = (value: unknown) => text(value) && /^\/[mg]\/[A-Za-z0-9_-]+$/.test(value);

function validRequest(value: unknown): value is TripRequest {
  if (!record(value) || !text(value.origin) || !cityId(value.origin_city_id) || !integer(value.adults) || value.adults < 1
    || !integer(value.budget_flexibility_pct) || value.budget_flexibility_pct < 0 || value.budget_flexibility_pct > 30
    || !record(value.destination_pref) || !record(value.time_pref)) return false;
  if (value.budget_eur != null && (!integer(value.budget_eur) || value.budget_eur < 1)) return false;
  const destination = value.destination_pref, time = value.time_pref;
  if (!(destination.mode === "open" || (destination.mode === "fixed" && text(destination.destination) && cityId(destination.city_id)))) return false;
  if (time.mode === "exact_dates") {
    if (!text(time.start_date) || !text(time.end_date) || !/^\d{4}-\d{2}-\d{2}$/.test(time.start_date) || !/^\d{4}-\d{2}-\d{2}$/.test(time.end_date) || time.end_date <= time.start_date) return false;
  } else {
    if (!(["month", "season", "flexible_window"] as unknown[]).includes(time.mode)) return false;
    if (time.mode === "month" && (!integer(time.month) || time.month < 1 || time.month > 12)) return false;
    if (time.mode === "season" && !(["spring", "summer", "autumn", "winter"] as unknown[]).includes(time.season)) return false;
    for (const days of [time.min_days, time.max_days]) if (days != null && (!integer(days) || days < 1)) return false;
    if (number(time.min_days) && number(time.max_days) && time.min_days > time.max_days) return false;
  }
  if (!maybeText(value.origin_airport_code) || !maybeText(destination.airport_code)) return false;
  if (value.vibe != null) {
    if (!record(value.vibe) || !maybeText(value.vibe.free_text) || !list(value.vibe.themes) || !list(value.vibe.environments)
      || (value.vibe.pace != null && !(["slow", "balanced", "intense"] as unknown[]).includes(value.vibe.pace))) return false;
  }
  return true;
}
function validLeg(value: unknown) {
  return record(value) && integer(value.duration_minutes) && value.duration_minutes > 0 && Array.isArray(value.segments) && value.segments.length > 0
    && value.segments.every((segment: unknown) => record(segment) && [segment.departure_airport, segment.arrival_airport, segment.departure_local, segment.arrival_local, segment.airline, segment.flight_number].every(text));
}
function validRedirect(value: unknown) { return value == null || (record(value) && text(value.url) && text(value.label)); }
function validProposal(value: unknown) {
  if (!record(value) || !record(value.destination) || !text(value.destination.name) || !text(value.destination.reason) || !maybeText(value.destination.country) || !maybeText(value.destination.caution)
    || !record(value.period) || !text(value.period.start) || !text(value.period.end) || !price(value.total_price_eur)
    || !record(value.flight) || !text(value.flight.airline) || !price(value.flight.price_eur) || !integer(value.flight.stops)
    || !validLeg(value.flight.outbound) || !validLeg(value.flight.inbound) || !validRedirect(value.flight.redirect)
    || !record(value.hotel) || !text(value.hotel.name) || !integer(value.hotel.nights) || value.hotel.nights < 1 || !price(value.hotel.total_price_eur)
    || !maybeNumber(value.hotel.rating) || !(value.hotel.nightly_price_eur == null || price(value.hotel.nightly_price_eur))
    || !validRedirect(value.hotel.redirect) || !validRedirect(value.hotel.search_redirect) || !record(value.hotel.details)) return false;
  const details = value.hotel.details;
  if (![details.description, details.address, details.property_type, details.check_in_time, details.check_out_time].every(maybeText)
    || ![details.stars, details.reviews].every(maybeNumber) || ![details.amenities, details.essential_info].every((items) => items == null || list(items))) return false;
  if (value.recommendations != null && !list(value.recommendations)) return false;
  if (value.selection_profiles != null && (!list(value.selection_profiles) || !value.selection_profiles.every((profile) => ["cheapest", "comfortable", "balanced"].includes(profile)))) return false;
  if (value.summary != null && (!record(value.summary) || ![value.summary.proposal_id, value.summary.title, value.summary.advantage].every(text) || !maybeText(value.summary.tradeoff))) return false;
  if (value.comparison != null && (!record(value.comparison) || !text(value.comparison.proposal_id) || !text(value.comparison.reference_id) || !price(value.comparison.extra_price_eur)
    || ![value.comparison.stops_delta, value.comparison.duration_delta_minutes, value.comparison.early_departures_delta].every(integer))) return false;
  if (value.travel_context != null && (!record(value.travel_context) || !list(value.travel_context.warnings) || !maybeText(value.travel_context.rationale)
    || !Array.isArray(value.travel_context.alternatives) || !value.travel_context.alternatives.every((period: unknown) => record(period) && [period.start, period.end, period.reason].every(text)))) return false;
  return true;
}
function validOutcome(value: unknown): value is SearchOutcome {
  if (!record(value)) return false;
  if (value.kind === "empty") return text(value.code) && (EMPTY_SEARCH_CODES as readonly string[]).includes(value.code) && text(value.message);
  if (value.kind !== "results" || !record(value.result)) return false;
  const result = value.result;
  return Array.isArray(result.proposals) && result.proposals.length >= 1 && result.proposals.length <= 3 && result.proposals.every(validProposal)
    && ["complete", "partial"].includes(String(result.search_status)) && ["not_requested", "generated", "unavailable"].includes(String(result.summary_status))
    && Array.isArray(result.search_issues) && result.search_issues.every((issue: unknown) => record(issue) && text(issue.destination) && text(issue.message));
}

// Keep only request fields owned by the UI and omit diagnostic trace from the result.
function cleanRequest(request: TripRequest): TripRequest {
  const { origin, origin_city_id, adults, budget_flexibility_pct, origin_airport_code, budget_eur, destination_pref, time_pref, vibe } = request;
  return JSON.parse(JSON.stringify({ origin, origin_city_id, adults, budget_flexibility_pct, origin_airport_code, budget_eur, destination_pref, time_pref, vibe }));
}
function cleanOutcome(outcome: SearchOutcome): SearchOutcome {
  if (outcome.kind === "empty") return { kind: "empty", code: outcome.code, message: outcome.message };
  const { proposals, search_status, search_issues, summary_status } = outcome.result;
  return JSON.parse(JSON.stringify({ kind: "results", result: { proposals, search_status, search_issues, summary_status } }));
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (record(value)) return Object.fromEntries(Object.keys(value).sort().filter((key) => value[key] !== undefined).map((key) => [key, canonical(value[key])]));
  return value;
}
export function searchRequestKey(request: TripRequest) { return JSON.stringify(canonical(cleanRequest(request))); }

export function requestToDraft(request: TripRequest): Record<string, string> {
  const draft: Record<string, string> = {
    origin: request.origin, origin_city_id: request.origin_city_id, origin_airport_code: request.origin_airport_code ?? "",
    adults: String(request.adults), budget_eur: request.budget_eur == null ? "" : String(request.budget_eur),
    budget_flexibility_pct: String(request.budget_flexibility_pct), "destination_pref.mode": request.destination_pref.mode, "time_pref.mode": request.time_pref.mode,
    "vibe.free_text": request.vibe?.free_text ?? "", "vibe.pace": request.vibe?.pace ?? "",
  };
  if (request.destination_pref.mode === "fixed") Object.assign(draft, {
    "destination_pref.destination": request.destination_pref.destination, "destination_pref.city_id": request.destination_pref.city_id,
    "destination_pref.airport_code": request.destination_pref.airport_code ?? "",
  });
  for (const [key, value] of Object.entries(request.time_pref)) draft[`time_pref.${key}`] = String(value);
  for (const [key, values] of Object.entries({ themes: request.vibe?.themes ?? [], environments: request.vibe?.environments ?? [] })) {
    values.forEach((value, index) => { draft[`vibe.${key}[${index}]`] = value; });
  }
  return draft;
}
export function draftList(draft: Record<string, string>, name: string) {
  return Object.entries(draft).filter(([key, value]) => key.startsWith(`${name}[`) && value.trim()).map(([, value]) => value);
}

export function createSearchSession(getStorage: () => SessionStorage | undefined) {
  let snapshot = EMPTY_SEARCH_SESSION;
  const listeners = new Set<() => void>();
  function update(next: SearchSessionSnapshot) { snapshot = next; listeners.forEach((notify) => notify()); }
  function persist(entries: SavedSearch[]) {
    let issue = "";
    try {
      const storage = getStorage();
      if (!storage) throw new Error("Unavailable storage");
      storage.setItem(SEARCH_SESSION_KEY, JSON.stringify({ version: 1, entries }));
    } catch { issue = "Browser storage is unavailable or full. Recent searches may not survive a refresh."; }
    update({ entries, ready: true, storageIssue: issue });
  }
  function hydrate() {
    if (snapshot.ready) return;
    let entries: SavedSearch[] = [], issue = "";
    try {
      const raw = getStorage()?.getItem(SEARCH_SESSION_KEY);
      if (raw) {
        const envelope: unknown = JSON.parse(raw);
        if (!record(envelope) || envelope.version !== 1 || !Array.isArray(envelope.entries)) throw new Error("Unsupported history");
        const seen = new Set<string>();
        for (const value of envelope.entries) {
          if (!record(value) || !text(value.id) || !value.id || !text(value.savedAt) || !Number.isFinite(Date.parse(value.savedAt)) || !validRequest(value.request) || !validOutcome(value.outcome)) {
            issue = "Some saved searches could not be restored."; continue;
          }
          const key = searchRequestKey(value.request);
          if (seen.has(key)) continue;
          seen.add(key);
          entries.push({ id: value.id, savedAt: value.savedAt, request: cleanRequest(value.request), outcome: cleanOutcome(value.outcome) });
        }
        entries = entries.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)).slice(0, MAX_SAVED_SEARCHES);
      }
    } catch { issue = "Saved searches could not be restored. New searches can still be saved."; }
    update({ entries, ready: true, storageIssue: issue });
  }
  return {
    getSnapshot: () => snapshot,
    subscribe: (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; },
    hydrate,
    find(request: TripRequest) { hydrate(); const key = searchRequestKey(request); return snapshot.entries.find((entry) => searchRequestKey(entry.request) === key); },
    remember(request: TripRequest, outcome: SearchOutcome): SavedSearch {
      hydrate();
      if (!validRequest(request) || !validOutcome(outcome)) throw new Error("The search could not be saved because its data is incomplete.");
      const key = searchRequestKey(request);
      const previous = snapshot.entries.find((entry) => searchRequestKey(entry.request) === key);
      const entry: SavedSearch = { id: previous?.id ?? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`), savedAt: new Date().toISOString(), request: cleanRequest(request), outcome: cleanOutcome(outcome) };
      persist([entry, ...snapshot.entries.filter((item) => searchRequestKey(item.request) !== key)].slice(0, MAX_SAVED_SEARCHES));
      return entry;
    },
    remove(id: string) { hydrate(); persist(snapshot.entries.filter((entry) => entry.id !== id)); },
    clear() { persist([]); },
  };
}
