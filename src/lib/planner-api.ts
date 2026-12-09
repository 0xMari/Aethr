// Request fields follow the FastAPI ProposalRequest contract.
export type DestinationMode = "fixed" | "open";
export type TimeMode = "exact_dates" | "month" | "season" | "flexible_window";
type Season = "spring" | "summer" | "autumn" | "winter";
type Pace = "slow" | "balanced" | "intense";

export interface LocationOption {
  name: string;
  city_id: string;
  description?: string | null;
  transport_locations: { id: string; name?: string | null }[];
}

export interface TripRequest {
  origin: string;
  origin_city_id: string;
  origin_airport_code?: string;
  adults: number;
  budget_eur?: number;
  budget_flexibility_pct: number;
  destination_pref: { mode: "open" } | { mode: "fixed"; destination: string; city_id: string; airport_code?: string };
  time_pref: { mode: "exact_dates"; start_date: string; end_date: string }
    | ({ mode: "month"; month: number } | { mode: "season"; season: Season } | { mode: "flexible_window" }) & { min_days?: number; max_days?: number };
  vibe?: { free_text?: string; themes: string[]; environments: string[]; pace?: Pace };
}

export interface Redirect { url: string; label: string; kind?: "search" | "property_website" | "hotel_search" }
export interface FlightSegment {
  departure_airport: string;
  arrival_airport: string;
  departure_local: string;
  arrival_local: string;
  airline: string;
  flight_number: string;
}
export interface FlightLeg { segments: FlightSegment[]; duration_minutes: number }
export interface TripProposal {
  destination: { name: string; country?: string | null; reason: string; caution?: string | null };
  period: { start: string; end: string; reason: string };
  total_price_eur: string;
  flight: {
    origin: string; destination: string; airline: string; price_eur: string; stops: number;
    outbound: FlightLeg; inbound: FlightLeg; redirect?: Redirect | null;
  };
  hotel: {
    name: string; nights: number; total_price_eur: string; nightly_price_eur?: string | null;
    rating?: number | null; redirect?: Redirect | null; search_redirect?: Redirect | null;
    vibe_match_status: "not_verified";
    details: {
      description?: string | null; address?: string | null; property_type?: string | null;
      stars?: number | null; hotel_class?: string | null; reviews?: number | null;
      check_in_time?: string | null; check_out_time?: string | null;
      amenities?: string[] | null; excluded_amenities?: string[] | null; essential_info?: string[] | null;
    };
  };
  selection_profiles: ("cheapest" | "comfortable" | "balanced")[];
  comparison?: {
    proposal_id: string; reference_id: string; extra_price_eur: string;
    stops_delta: number; duration_delta_minutes: number; early_departures_delta: number;
  } | null;
  summary?: { proposal_id: string; title: string; advantage: string; tradeoff?: string | null } | null;
  recommendations: string[];
  travel_context?: {
    warnings: string[]; rationale?: string | null;
    alternatives: { start: string; end: string; reason: string }[];
    alternatives_status: "suggestions_only";
  } | null;
}
export interface SearchResult {
  proposals: TripProposal[];
  search_status: "complete" | "partial";
  search_issues: { destination: string; message: string }[];
  summary_status: "not_requested" | "generated" | "unavailable";
}
interface PublicError {
  code: string;
  message: string;
  issues?: { location: (string | number)[]; message: string; type: string }[];
  location_options?: string[];
}
export class PlannerApiError extends Error {
  details: PublicError;
  constructor(details: PublicError) {
    super(details.message);
    this.details = details;
  }
}

const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export function buildTripRequest(data: FormData): TripRequest {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const list = (name: string) => Array.from(data.entries())
    .filter(([key]) => key.startsWith(`${name}[`))
    .map(([, value]) => String(value).trim()).filter(Boolean);
  const mode = text("time_pref.mode") as TimeMode;
  const duration = {
    ...(text("time_pref.min_days") && { min_days: Number(text("time_pref.min_days")) }),
    ...(text("time_pref.max_days") && { max_days: Number(text("time_pref.max_days")) }),
  };
  const time: TripRequest["time_pref"] = mode === "exact_dates"
    ? { mode, start_date: text("time_pref.start_date"), end_date: text("time_pref.end_date") }
    : mode === "month" ? { mode, month: Number(text("time_pref.month")), ...duration }
    : mode === "season" ? { mode, season: text("time_pref.season") as Season, ...duration }
    : { mode: "flexible_window", ...duration };
  const themes = list("vibe.themes");
  const environments = list("vibe.environments");
  const freeText = text("vibe.free_text");
  const pace = text("vibe.pace") as Pace | "";
  const originId = text("origin_city_id");
  const destinationId = text("destination_pref.city_id");
  if (!originId || (text("destination_pref.mode") === "fixed" && !destinationId)) {
    throw new Error("Choose your cities from the location suggestions before searching.");
  }
  return {
    origin: text("origin"), origin_city_id: originId,
    ...(text("origin_airport_code") && { origin_airport_code: text("origin_airport_code") }),
    adults: Number(text("adults")),
    ...(text("budget_eur") && { budget_eur: Number(text("budget_eur")) }),
    budget_flexibility_pct: Number(text("budget_flexibility_pct")),
    destination_pref: text("destination_pref.mode") === "open" ? { mode: "open" }
      : { mode: "fixed", destination: text("destination_pref.destination"), city_id: destinationId,
          ...(text("destination_pref.airport_code") && { airport_code: text("destination_pref.airport_code") }) },
    time_pref: time,
    ...((freeText || themes.length || environments.length || pace) && {
      vibe: { themes, environments, ...(freeText && { free_text: freeText }), ...(pace && { pace }) },
    }),
  };
}

async function readJson(response: Response) {
  try { return await response.json(); }
  catch { throw new Error("The planner returned an unreadable response. Please check the backend."); }
}

export async function searchLocations(query: string, signal: AbortSignal): Promise<LocationOption[]> {
  const response = await fetch(`${baseUrl}/locations?q=${encodeURIComponent(query)}`, { signal });
  const body = await readJson(response);
  if (!response.ok) throw new PlannerApiError(body);
  if (!Array.isArray(body.locations)) throw new Error("Location suggestions are temporarily unavailable.");
  return body.locations;
}

export async function submitTrip(request: TripRequest): Promise<SearchResult> {
  // Deliberately one request: retrying can duplicate paid provider work.
  const response = await fetch(`${baseUrl}/proposals`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request),
  });
  const body = await readJson(response);
  if (!response.ok || typeof body.code === "string") throw new PlannerApiError(body);
  if (!Array.isArray(body.proposals) || body.proposals.length < 1 || body.proposals.length > 3) {
    throw new Error("The planner returned an unexpected result. Please check the backend.");
  }
  return body as SearchResult;
}
