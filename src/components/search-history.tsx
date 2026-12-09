"use client";

import { useEffect, useRef } from "react";
import type { SavedSearch } from "@/lib/session-searches";
import { MAX_SAVED_SEARCHES } from "@/lib/session-searches";
import { money, tripDate } from "@/lib/trip-format";
import styles from "./search-history.module.css";

export function savedSearchPeriod(entry: SavedSearch) {
  const time = entry.request.time_pref;
  if (time.mode === "exact_dates") return `${tripDate(time.start_date)} – ${tripDate(time.end_date)}`;
  const period = time.mode === "month" ? new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, time.month - 1, 1)))
    : time.mode === "season" ? `${time.season[0].toUpperCase()}${time.season.slice(1)}` : "Flexible period";
  const duration = time.min_days && time.max_days ? time.min_days === time.max_days ? `${time.min_days} days` : `${time.min_days}–${time.max_days} days`
    : time.min_days ? `At least ${time.min_days} days` : time.max_days ? `Up to ${time.max_days} days` : "";
  return [period, duration].filter(Boolean).join(" · ");
}

export function SearchHistory({ entries, storageIssue, activeId, onOpen, onEdit, onRemove, onNew, onClose }: {
  entries: SavedSearch[]; storageIssue: string; activeId: string | null;
  onOpen: (entry: SavedSearch) => void; onEdit: (entry: SavedSearch) => void; onRemove: (id: string) => void;
  onNew: () => void; onClose: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }); }, []);
  return <section className={styles.history} aria-label="Your searches">
    <nav className={styles.toolbar} aria-label="Search history navigation"><button type="button" onClick={onClose}>← Back</button><span>Room for another possibility</span><button type="button" onClick={onNew}>New search <span aria-hidden="true">→</span></button></nav>
    <div className={styles.scroll}>
      <header className={styles.hero}><div><p className={styles.kicker}>Good ideas are worth keeping</p><h1 ref={headingRef} tabIndex={-1}>Your searches.</h1></div><p>Your latest {MAX_SAVED_SEARCHES} searches, kept in this tab.<br />Pick up where you left off, or try a different direction.</p></header>
      {storageIssue && <p className={styles.notice} role="status">{storageIssue}</p>}
      {!entries.length ? <div className={styles.empty}><span className={styles.emptyMark} aria-hidden="true">↗</span><h2>A little space for<br />your next chapter.</h2><p>Completed searches will appear here with their brief and available offers.</p><button type="button" onClick={onClose}>Back to your brief <span aria-hidden="true">→</span></button></div>
        : <div className={styles.entries}>{entries.map((entry, index) => {
          const { request, outcome } = entry;
          const offers = outcome.kind === "results" ? outcome.result.proposals : [];
          const price = offers.length ? Math.min(...offers.map((offer) => Number(offer.total_price_eur))) : null;
          const title = request.destination_pref.mode === "fixed" ? request.destination_pref.destination : "Open to discovery";
          const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(entry.savedAt));
          const vibe = request.vibe?.free_text || [...(request.vibe?.themes ?? []), ...(request.vibe?.environments ?? [])].join(", ");
          return <article key={entry.id} className={styles.entry} data-current={activeId === entry.id}>
            <div className={styles.entryTop}><span className={styles.number}>{String(index + 1).padStart(2, "0")}</span><p><time dateTime={entry.savedAt}>{time}</time><span>{activeId === entry.id ? "Currently open" : "Saved in this tab"}</span></p><button type="button" className={styles.remove} onClick={() => { onRemove(entry.id); requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true })); }} aria-label={`Remove saved search ${index + 1}: ${request.origin} to ${title}`}>Remove</button></div>
            <div className={styles.entryBody}>
              <div className={styles.brief}><p className={styles.kicker}>From {request.origin} · {request.adults} adult{request.adults === 1 ? "" : "s"}</p><h2>{title}</h2><p className={styles.period}>{savedSearchPeriod(entry)}</p>
                <p className={styles.budget}>{request.budget_eur ? `${money(String(request.budget_eur))} preferred budget · ${request.budget_flexibility_pct}% flexibility` : "No budget specified"}</p>
                {(vibe || request.vibe?.pace) && <p className={styles.vibe}>{[vibe, request.vibe?.pace ? `${request.vibe.pace} pace` : ""].filter(Boolean).join(" · ")}</p>}
              </div>
              <div className={styles.outcome}><p className={styles.kicker}>{offers.length ? `${offers.length} ${offers.length === 1 ? "possibility" : "possibilities"}` : "No matching offers"}</p>
                {offers.length ? <><p className={styles.destinations}>{offers.map((offer) => offer.destination.name).join(" · ")}</p><p className={styles.price}>From {money(String(price))}</p>{outcome.kind === "results" && outcome.result.search_status === "partial" && <p className={styles.partial}>Partial results · available offers saved</p>}</>
                  : outcome.kind === "empty" && <p className={styles.emptyMessage}>{outcome.message}</p>}
                <div className={styles.actions}><button type="button" onClick={() => onEdit(entry)}>Edit brief</button><button type="button" onClick={() => onOpen(entry)}>{offers.length ? "View results" : "View search"}<span aria-hidden="true">→</span></button></div>
              </div>
            </div>
          </article>;
        })}</div>}
      {!!entries.length && <p className={styles.footnote}>Saved offers reflect the time of each search. Opening them uses the saved copy; no new search is made.</p>}
    </div>
  </section>;
}
