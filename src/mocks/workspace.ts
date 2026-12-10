import { PlannerApiError, type LocationOption, type SearchResult, type TripRequest } from "../lib/planner-api";
import type { SavedSearch } from "../lib/session-searches";
import data from "./workspace.json";

// Edit workspace.json to customise the brief, offers, locations and messages.
export const mockRequest = data.request as TripRequest;
export const mockResult = data.result as SearchResult;
export const mockLocations = data.locations as LocationOption[];
export const mockMessages = data.messages;

export const mockPartialResult: SearchResult = {
  ...mockResult,
  proposals: [{ ...mockResult.proposals[0], summary: null,
    hotel: { ...mockResult.proposals[0].hotel, rating: null, details: {}, redirect: null },
    flight: { ...mockResult.proposals[0].flight, redirect: null },
  }],
  search_status: "partial", summary_status: "unavailable",
  search_issues: [{ destination: "Valencia", message: "Accommodation search could not be completed." }],
};

export const mockHistory: SavedSearch[] = [
  { id: "mock-discovery", savedAt: "2026-12-10T09:30:00Z", request: mockRequest, outcome: { kind: "results", result: mockResult } },
  { id: "mock-lisbon", savedAt: "2026-12-09T15:15:00Z", request: { ...mockRequest, adults: 1,
    destination_pref: { mode: "fixed", destination: "Lisbon", city_id: "/m/04llb", airport_code: "LIS" },
    time_pref: { mode: "month", month: 5, min_days: 4, max_days: 6 },
  }, outcome: { kind: "results", result: mockPartialResult } },
  { id: "mock-empty", savedAt: "2026-12-08T11:00:00Z", request: { ...mockRequest, budget_eur: 250,
    time_pref: { mode: "season", season: "summer", min_days: 5, max_days: 7 },
  }, outcome: { kind: "empty", code: "NO_AFFORDABLE_PROPOSAL", message: mockMessages.empty } },
];

export async function searchMockLocations(query: string, signal: AbortSignal): Promise<LocationOption[]> {
  signal.throwIfAborted();
  return mockLocations.filter((location) => `${location.name} ${location.description}`.toLowerCase().includes(query.trim().toLowerCase()));
}

export async function submitMockTrip(): Promise<SearchResult> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return structuredClone(mockResult);
}

export async function submitMockEmpty(): Promise<SearchResult> {
  throw new PlannerApiError({ code: "NO_AFFORDABLE_PROPOSAL", message: mockMessages.empty });
}

export async function submitMockError(): Promise<SearchResult> {
  throw new PlannerApiError({ code: "PROVIDER_UNAVAILABLE", message: mockMessages.error });
}
