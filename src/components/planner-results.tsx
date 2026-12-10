"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { FlightLeg, Redirect, SearchResult, TripProposal } from "@/lib/planner-api";
import { flightDuration, localTime, money, safeRedirect, tripDate } from "@/lib/trip-format";
import styles from "./planner-results.module.css";

const profiles = { cheapest: "Lowest price", comfortable: "More comfort", balanced: "Balanced choice" };

function OfferLink({ redirect, fallback }: { redirect?: Redirect | null; fallback: string }) {
  const href = safeRedirect(redirect?.url);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className={styles.offerLink}>{redirect?.label} <span aria-hidden="true">↗</span></a>
    : <p className={styles.muted}>{fallback}</p>;
}

function Leg({ leg, label }: { leg: FlightLeg; label: string }) {
  return (
    <section className={styles.leg}>
      <div className={styles.sectionHeading}><h3>{label}</h3><span>{flightDuration(leg.duration_minutes)} · {leg.segments.length === 1 ? "Non-stop" : `${leg.segments.length - 1} stop${leg.segments.length > 2 ? "s" : ""}`}</span></div>
      <ol className={styles.segments}>
        {leg.segments.map((segment, index) => (
          <li key={index}>
            <div className={styles.segmentMeta}><span>{segment.airline} · {segment.flight_number}</span><span>{tripDate(segment.departure_local)}</span></div>
            <div className={styles.flightRoute}>
              <div><strong>{localTime(segment.departure_local)}</strong><span>{segment.departure_airport}</span></div>
              <span className={styles.routeLine} aria-hidden="true">→</span>
              <div><strong>{localTime(segment.arrival_local)}</strong><span>{segment.arrival_airport}</span></div>
            </div>
            <p className={styles.muted}>Arrival {tripDate(segment.arrival_local)} · local times</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Comparison({ proposal, result }: { proposal: TripProposal; result: SearchResult }) {
  const comparison = proposal.comparison;
  if (!comparison) return null;
  const reference = result.proposals.findIndex((offer) => (offer.comparison?.proposal_id || offer.summary?.proposal_id) === comparison.reference_id);
  const same = comparison.proposal_id === comparison.reference_id;
  if (same) return <p className={styles.muted}>Reference offer for the comparison.</p>;
  const delta = (value: number, noun: string) => value === 0 ? `Same number of ${noun}` : `${Math.abs(value)} ${value > 0 ? "more" : "fewer"} ${noun}`;
  return <section className={styles.comparison}>
    <p className={styles.kicker}>Compared with {reference >= 0 ? `option 0${reference + 1}` : "the reference offer"}</p>
    <div><span>+{money(comparison.extra_price_eur)}</span><span>{delta(comparison.stops_delta, "stops")}</span>
      <span>{comparison.duration_delta_minutes === 0 ? "Same flight duration" : `${flightDuration(Math.abs(comparison.duration_delta_minutes))} ${comparison.duration_delta_minutes > 0 ? "longer" : "shorter"} flying`}</span>
      <span>{delta(comparison.early_departures_delta, "early departures")}</span></div>
  </section>;
}

function TripDetails({ proposal, result, adults }: { proposal: TripProposal; result: SearchResult; adults: number }) {
  const details = proposal.hotel.details;
  const advice = [...(proposal.travel_context?.warnings ?? []), ...(proposal.recommendations ?? [])];
  return (
    <>
      <div className={styles.detailGrid}>
        <section className={styles.detailSection}>
          <div className={styles.sectionHeading}><h2>The journey</h2><span>{money(proposal.flight.price_eur)} total</span></div>
          <Leg leg={proposal.flight.outbound} label="Outbound" />
          <Leg leg={proposal.flight.inbound} label="Return" />
          <OfferLink redirect={proposal.flight.redirect} fallback="A flight redirect is not available for this offer." />
        </section>
        <section className={styles.detailSection}>
          <div className={styles.sectionHeading}><h2>The stay</h2><span>{proposal.hotel.nights} nights</span></div>
          <h3 className={styles.hotelName}>{proposal.hotel.name}</h3>
          <div className={styles.hotelMetrics}>
            {details.stars != null && <span>{details.stars}-star property</span>}
            {proposal.hotel.rating != null && <span>Guest rating {proposal.hotel.rating}/5</span>}
            {details.reviews != null && <span>{details.reviews} reviews</span>}
          </div>
          {details.address && <p className={styles.muted}>{details.address}</p>}
          {details.description && <p className={styles.bodyText}>{details.description}</p>}
          <dl className={styles.breakdown}>
            <div><dt>Accommodation total</dt><dd>{money(proposal.hotel.total_price_eur)}</dd></div>
            {proposal.hotel.nightly_price_eur != null && <div><dt>Per night</dt><dd>{money(proposal.hotel.nightly_price_eur)}</dd></div>}
            {details.check_in_time && <div><dt>Check-in time</dt><dd>{details.check_in_time}</dd></div>}
            {details.check_out_time && <div><dt>Check-out time</dt><dd>{details.check_out_time}</dd></div>}
          </dl>
          {!!details.amenities?.length && <div><p className={styles.kicker}>Amenities</p><ul className={styles.amenities}>{details.amenities.map((amenity) => <li key={amenity}>{amenity}</li>)}</ul></div>}
          {!!details.essential_info?.length && <ul className={styles.adviceList}>{details.essential_info.map((info, index) => <li key={index}>{info}</li>)}</ul>}
          <p className={styles.muted}>Hotel suitability for your travel vibe has not been verified.</p>
          <OfferLink redirect={proposal.hotel.redirect || proposal.hotel.search_redirect} fallback="A hotel redirect is not available for this offer." />
        </section>
      </div>
      <div className={styles.detailBottom}>
        <section className={styles.totalSection}>
          <p className={styles.kicker}>The whole picture</p>
          <dl className={styles.breakdown}>
            <div><dt>Return flights</dt><dd>{money(proposal.flight.price_eur)}</dd></div>
            <div><dt>{proposal.hotel.nights} nights at the hotel</dt><dd>{money(proposal.hotel.total_price_eur)}</dd></div>
            <div className={styles.totalLine}><dt>Trip total · {adults} adult{adults === 1 ? "" : "s"}</dt><dd>{money(proposal.total_price_eur)}</dd></div>
          </dl>
          <Comparison proposal={proposal} result={result} />
        </section>
        <section className={styles.notesSection}>
          <p className={styles.kicker}>A little context</p>
          <p className={styles.bodyText}>{proposal.destination.reason}</p>
          {proposal.summary?.tradeoff && <p className={styles.bodyText}><span className={styles.muted}>The tradeoff — </span>{proposal.summary.tradeoff}</p>}
          {proposal.destination.caution && <p className={styles.bodyText}>{proposal.destination.caution}</p>}
          {proposal.travel_context?.rationale && <p className={styles.bodyText}>{proposal.travel_context.rationale}</p>}
          {!!advice.length && <ul className={styles.adviceList}>{advice.map((note, index) => <li key={index}>{note}</li>)}</ul>}
          {!!proposal.travel_context?.alternatives.length && <div className={styles.timingIdeas}><p className={styles.kicker}>Unpriced timing suggestions</p>{proposal.travel_context.alternatives.map((alternative, index) => <p key={index}>{tripDate(alternative.start)} – {tripDate(alternative.end)} · {alternative.reason}</p>)}</div>}
          <p className={styles.muted}>Climate and event notes are AI suggestions and have not been independently verified.</p>
        </section>
      </div>
    </>
  );
}

export function PlannerResults({ result, origin, adults, onEdit }: { result: SearchResult; origin: string; adults: number; onEdit: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const proposal = selected === null ? null : result.proposals[selected];

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    scrollRef.current?.scrollTo(0, 0);
  }, [selected]);

  return (
    <section className={styles.results} aria-label="Your travel possibilities">
      <nav className={styles.toolbar} aria-label="Results navigation">
        <button type="button" onClick={proposal ? () => setSelected(null) : onEdit}>← {proposal ? "All possibilities" : "Your brief"}</button>
        {/* <p><span>01 Brief complete</span><span className={styles.current}>02 {proposal ? "The details" : "Your possibilities"}</span></p> */}
        <button type="button" onClick={onEdit}>Edit trip ↗</button>
      </nav>
      <div ref={scrollRef} className={styles.resultsScroll}>
        <motion.div key={selected ?? "overview"} initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : .3 }}>
          <header className={styles.resultsHeader}>
            <div><p className={styles.kicker}>{proposal ? `${origin} → ${proposal.destination.name}` : "A brief became a possibility"}</p>
              <h1 ref={headingRef} tabIndex={-1}>{proposal ? proposal.destination.name : <>Somewhere<br />worth going.</>}</h1>
              {proposal?.destination.country && <p className={styles.country}>{proposal.destination.country}</p>}
            </div>
            <div className={styles.headerNote}>{proposal ? <><p className={styles.kicker}>Flights + stay · {adults} adult{adults === 1 ? "" : "s"}</p><p className={styles.heroPrice}>{money(proposal.total_price_eur)}</p><p>{tripDate(proposal.period.start)} – {tripDate(proposal.period.end)}</p></> : <><p className={styles.count}>0{result.proposals.length}<span> / possibilities</span></p><p>From {origin}. For {adults === 1 ? "you" : `${adults} travellers`}.<br />A few ways your next chapter could unfold.</p></>}</div>
          </header>
          {(result.search_status === "partial" || result.summary_status === "unavailable") && <aside className={styles.notice}>
            {result.search_status === "partial" && <p>We couldn’t complete every part of your search. These available trips are ready to explore.</p>}
            {result.summary_status === "unavailable" && <p>The offers are ready. AI summaries are currently unavailable.</p>}
          </aside>}
          {proposal ? <TripDetails proposal={proposal} result={result} adults={adults} /> : <>
            <div className={styles.cards}>
              {result.proposals.map((offer, index) => (
                <article key={index} className={styles.card}>
                  <div className={styles.cardTop}><span className={styles.optionNumber}>0{index + 1}</span><span className={styles.profile}>{offer.selection_profiles?.map((profile) => profiles[profile]).join(" · ") || "Your possibility"}</span></div>
                  <div className={styles.cardDestination}><p className={styles.kicker}>{offer.destination.country || "A new direction"}</p><h2>{offer.destination.name}</h2><p>{tripDate(offer.period.start)} – {tripDate(offer.period.end)}</p></div>
                  <div className={styles.pitch}><h3>{offer.summary?.title || "The trip at a glance"}</h3><p>{offer.summary?.advantage || offer.destination.reason}</p></div>
                  <dl className={styles.cardFacts}>
                    <div><dt>01 / The flight</dt><dd>{offer.flight.airline}<small>{offer.flight.stops === 0 ? "Non-stop return flights" : `${offer.flight.stops} stop${offer.flight.stops === 1 ? "" : "s"} across the round trip`}</small></dd></div>
                    <div><dt>02 / The stay</dt><dd>{offer.hotel.name}<small>{offer.hotel.nights} nights{offer.hotel.rating != null ? ` · Guest rating ${offer.hotel.rating}/5` : ""}</small></dd></div>
                  </dl>
                  {offer.summary?.tradeoff && <p className={styles.tradeoff}><span>The tradeoff</span>{offer.summary.tradeoff}</p>}
                  <div className={styles.cardFooter}><div><strong>{money(offer.total_price_eur)}</strong><span>Flights + stay · {adults} adult{adults === 1 ? "" : "s"} · total</span></div><button type="button" onClick={() => setSelected(index)} aria-label={`Explore option ${index + 1}: ${offer.destination.name}`}>Explore trip <span aria-hidden="true">→</span></button></div>
                </article>
              ))}
            </div>
            <p className={styles.footnote}>Each option combines return flights and one stay. Explore a trip for the full itinerary, price breakdown and available provider links.</p>
          </>}
        </motion.div>
      </div>
    </section>
  );
}
