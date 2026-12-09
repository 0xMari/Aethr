"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./planner-search.module.css";

export function PlannerSearch({ origin, destination, adults }: { origin: string; destination: string; adults: number }) {
  const [seconds, setSeconds] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <section className={styles.search} aria-label="Trip search in progress" aria-busy="true">
      <div className={styles.intro}>
        <p className={styles.kicker}>Your next chapter / taking shape</p>
        <h1 tabIndex={-1} ref={headingRef}>A little patience.<br />A world of<br /><span>possibilities.</span></h1>
        <p className={styles.description}>The best way there deserves a little thought. We’re bringing the pieces of your trip together.</p>
        <div className={styles.brief}><span>From {origin}</span><span>{destination}</span><span>{adults} adult{adults === 1 ? "" : "s"}</span></div>
      </div>
      <div className={styles.waiting}>
        <div className={styles.orbit} aria-hidden="true"><i /><i /><i /><span /></div>
        <div className={styles.statusLine}><span className={styles.liveDot} /><p role="status">Your search is in progress</p><span className={styles.elapsed} aria-label={`Elapsed time ${elapsed}`}>{elapsed}</span></div>
        <p className={styles.explanation}><span className={styles.estimate}>Estimated time: around 3 minutes.</span> This demo uses a free AI model, so searches may take a little longer.</p>
        <p className={styles.explanation}>{seconds >= 45 ? "Still working. Open destinations and flexible dates can take longer. We’ll show your offers as soon as the search finishes." : "Considering destinations, timing, flights and places to stay. Please keep this tab open."}</p>
        <p className={styles.footnote}>You’ll see up to three complete flight + stay combinations.</p>
      </div>
    </section>
  );
}

export function PlannerEmpty({ message, onEdit }: { message: string; onEdit: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);
  return <section className={styles.search}>
    <div className={styles.intro}><p className={styles.kicker}>A little room to rethink</p><h1 ref={headingRef} tabIndex={-1}>A different<br /><span>direction?</span></h1><p className={styles.description}>{message}</p></div>
    <div className={styles.empty}><p>No matching combination this time.</p><p className={styles.explanation}>A wider date window, a different destination or a little budget flexibility may open up more possibilities.</p><button type="button" className={styles.editButton} onClick={onEdit}>Adjust your brief <span aria-hidden="true">→</span></button></div>
  </section>;
}
