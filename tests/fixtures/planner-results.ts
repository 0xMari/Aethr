import type { SearchResult, TripProposal } from "../../src/lib/planner-api";

// Synthetic offers for offline UI checks only. Never used by production views.
function offer(index: number, name: string, country: string, airport: string, hotel: string, total: string): TripProposal {
  return {
    destination: { name, country, reason: "Walkable neighbourhoods, local food and an easy pace.", caution: null },
    period: { start: "2027-05-10", end: "2027-05-14", reason: "A four-night stay within your preferred window." },
    total_price_eur: total,
    flight: {
      origin: "Milan", destination: name, airline: "Example Air", price_eur: "180.24", stops: 0,
      outbound: { duration_minutes: 165, segments: [{ departure_airport: "MXP", arrival_airport: airport, departure_local: "2027-05-10T09:30:00", arrival_local: "2027-05-10T11:15:00", airline: "Example Air", flight_number: "EA101" }] },
      inbound: { duration_minutes: 155, segments: [{ departure_airport: airport, arrival_airport: "MXP", departure_local: "2027-05-14T16:30:00", arrival_local: "2027-05-14T20:05:00", airline: "Example Air", flight_number: "EA102" }] },
      redirect: { url: "https://example.com/flights", label: "Explore flights", kind: "search" },
    },
    hotel: {
      name: hotel, nights: 4, total_price_eur: (Number(total) - 180.24).toFixed(2), nightly_price_eur: null,
      rating: 4.3, vibe_match_status: "not_verified", redirect: { url: "https://example.com/stay", label: "Explore this stay", kind: "hotel_search" },
      details: { stars: 3, description: "A fictional property used to test the interface.", address: "Sample neighbourhood", amenities: ["Wi-Fi", "Breakfast available"], reviews: 182, check_in_time: "15:00", check_out_time: "11:00" },
    },
    selection_profiles: [index === 0 ? "cheapest" : index === 1 ? "balanced" : "comfortable"],
    summary: { proposal_id: `proposal_${index + 1}`, title: ["A slower kind of city break", "Room for a little discovery", "An easy way to get away"][index], advantage: "An easy return journey with time to explore the city on foot.", tradeoff: "The hotel is a little further from the historic centre." },
    recommendations: ["Leave an afternoon open for neighbourhood walks."],
    comparison: { proposal_id: `proposal_${index + 1}`, reference_id: "proposal_1", extra_price_eur: (Number(total) - 430.24).toFixed(2), stops_delta: 0, duration_delta_minutes: index * 15, early_departures_delta: 0 },
    travel_context: { warnings: [], rationale: "A short break with flexible pacing.", alternatives: [], alternatives_status: "suggestions_only" },
  };
}

export const completeResult: SearchResult = {
  proposals: [offer(0, "Lisbon", "Portugal", "LIS", "Sample Courtyard Stay", "430.24"), offer(1, "Valencia", "Spain", "VLC", "Sample Garden House", "512.60"), offer(2, "Porto", "Portugal", "OPO", "Sample River Rooms", "596.10")],
  search_status: "complete", search_issues: [], summary_status: "generated",
};

export const partialResult: SearchResult = {
  ...completeResult,
  proposals: [{ ...completeResult.proposals[0], summary: null, hotel: { ...completeResult.proposals[0].hotel, rating: null, details: {}, redirect: null }, flight: { ...completeResult.proposals[0].flight, redirect: null } }],
  search_status: "partial", summary_status: "unavailable",
  search_issues: [{ destination: "Valencia", message: "Accommodation search could not be completed." }],
};
