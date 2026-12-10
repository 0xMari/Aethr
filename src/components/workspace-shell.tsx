"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./workspace-shell.module.css";
import { LocationInput } from "./location-input";
import { AdultInput } from "./adult-input";
import { TimePreferenceFields } from "./time-preference-fields";
import { FormSelect } from "./form-select";
import { PlannerResults } from "./planner-results";
import { SearchHistory } from "./search-history";
import { searchSession, useSearchSession } from "@/hooks/use-search-session";
import { draftList, EMPTY_SEARCH_CODES, requestToDraft, type SavedSearch } from "@/lib/session-searches";
import { PlannerEmpty, PlannerSearch } from "./planner-search";
import { buildTripRequest, submitTrip, searchLocations, PlannerApiError, type SearchResult, type TripRequest, type LocationOption, type DestinationMode, type TimeMode } from "@/lib/planner-api";


const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const steps = [
  { name: "Departure", title: "Every journey\nstarts somewhere.", description: "Where are you setting off from, and who’s coming along?", aside: "A familiar place.\nAn unfamiliar horizon." },
  { name: "Destination", title: "A place in mind.\nOr an open mind.", description: "Follow a destination you love, or leave room for a little discovery.", aside: "The world is wide.\nLeave a little room." },
  { name: "When", title: "Find your\nmoment to go.", description: "Exact dates or a little flexibility. We’ll work around your rhythm.", aside: "Somewhere between\nnow and someday." },
  { name: "Budget", title: "Make room for\nwhat matters.", description: "Set a comfortable budget for flights and accommodation, together.", aside: "Good possibilities.\nOn your terms." },
  { name: "Travel vibe", title: "Less itinerary.\nMore you.", description: "Slow mornings? Busy streets? Tell us what a good escape feels like.", aside: "It’s a feeling,\nbefore it’s a place." },
  { name: "Your brief", title: "A little closer\nto somewhere.", description: "Your starting point, all in one place. Take a look before the next chapter.", aside: "The beginning\nof a good story." },
] as const;

const inputClass = styles.input;

function PreferenceList({ name, label, defaultItems = [] }: { name: string; label: string; defaultItems?: string[] }) {
  const [items, setItems] = useState<string[]>(defaultItems.length ? defaultItems : [""]);
  return (
    <fieldset className={styles.preferenceList}>
      <legend>{label} <span className={styles.optional}>optional</span></legend>
      {items.map((item, index) => (
        <label key={index} className={styles.field}>
          <span className={styles.srOnly}>{label} {index + 1}</span>
          <input className={inputClass} name={`${name}[${index}]`} value={item} maxLength={80}
            placeholder={label === "Themes" ? "e.g. art, food, architecture" : "e.g. coast, city, mountains"}
            onChange={(event) => {
              const value = event.target.value;
              setItems((current) => current.map((entry, i) => i === index ? value : entry));
            }} />
        </label>
      ))}
      <div className={styles.listActions}>
        <button type="button" disabled={items.length >= 20} onClick={() => setItems((current) => [...current, ""])}>+ Add another</button>
        {items.length > 1 && <button type="button" onClick={() => setItems((current) => current.slice(0, -1))}>Remove last</button>}
      </div>
    </fieldset>
  );
}

export interface WorkspaceInitialState {
  request?: TripRequest;
  step?: number;
  result?: SearchResult;
  historyOpen?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  errorMessage?: string;
}

export function WorkspaceShell({ search = submitTrip, locations = searchLocations, session = searchSession, initial = {} }: {
  search?: typeof submitTrip;
  locations?: typeof searchLocations;
  session?: typeof searchSession;
  initial?: WorkspaceInitialState;
} = {}) {
  const { entries, ready: historyReady, storageIssue } = useSearchSession(session);
  const draft = initial.request ? requestToDraft(initial.request) : {};
  const [historyOpen, setHistoryOpen] = useState(initial.historyOpen ?? false);
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);
  const [cacheHit, setCacheHit] = useState(false);
  const [cacheWarning, setCacheWarning] = useState("");
  const [initialDraft, setInitialDraft] = useState<Record<string, string>>(draft);
  const [formRevision, setFormRevision] = useState(0);
  const historyButtonRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(initial.step ?? 0);
  const [destinationMode, setDestinationMode] = useState<DestinationMode>(initial.request?.destination_pref.mode ?? "fixed");
  const [timeMode, setTimeMode] = useState<TimeMode>(initial.request?.time_pref.mode ?? "exact_dates");
  const [showMore, setShowMore] = useState(!!(initial.request?.vibe?.themes.length || initial.request?.vibe?.environments.length));
  const [pace, setPace] = useState(initial.request?.vibe?.pace ?? "");
  const [brief, setBrief] = useState<Record<string, string>>(draft);
  const [isSubmitting, setIsSubmitting] = useState(initial.loading ?? false);
  const [submitError, setSubmitError] = useState(initial.errorMessage ?? "");
  const [result, setResult] = useState<SearchResult | null>(initial.result ?? null);
  const [noResults, setNoResults] = useState(initial.emptyMessage ?? "");
  const submittingRef = useRef(false);
  const formBodyRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useReducedMotion();
  const current = steps[step];

  function restoreSearch(entry: SavedSearch, edit = false) {
    if (submittingRef.current) return;
    const draft = requestToDraft(entry.request);
    setInitialDraft(draft); setBrief(draft); setFormRevision((value) => value + 1);
    setDestinationMode(entry.request.destination_pref.mode); setTimeMode(entry.request.time_pref.mode);
    setPace(entry.request.vibe?.pace ?? "");
    setShowMore(!!(entry.request.vibe?.themes.length || entry.request.vibe?.environments.length));
    setSubmitError(""); setCacheWarning(""); setActiveSearchId(entry.id); setCacheHit(!edit);
    setHistoryOpen(false); setStep(5);
    setResult(!edit && entry.outcome.kind === "results" ? entry.outcome.result : null);
    setNoResults(!edit && entry.outcome.kind === "empty" ? entry.outcome.message : "");
    if (edit) requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }
  function newSearch() {
    if (submittingRef.current) return;
    setInitialDraft({}); setBrief({}); setFormRevision((value) => value + 1);
    setDestinationMode("fixed"); setTimeMode("exact_dates"); setPace(""); setShowMore(false);
    setResult(null); setNoResults(""); setSubmitError(""); setCacheWarning("");
    setActiveSearchId(null); setCacheHit(false); setStep(0); setHistoryOpen(false);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }
  function editCurrentBrief() {
    setResult(null); setNoResults(""); setStep(5);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }
  function initialLocation(name: string, idName: string): LocationOption | undefined {
    return initialDraft[name] && initialDraft[idName] ? { name: initialDraft[name], city_id: initialDraft[idName], transport_locations: [] } : undefined;
  }

  function navigate(target: number) {
    if (submittingRef.current) return;
    setSubmitError("");
    setResult(null);
    setNoResults("");
    if (target > step) {
      const controls = formRef.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[data-step="${step}"] input, [data-step="${step}"] select, [data-step="${step}"] textarea`);
      if (controls) {
        for (const control of controls) {
          if (!control.reportValidity()) return;
        }
      }
    }
    if (formRef.current) {
      setBrief(Object.fromEntries(Array.from(new FormData(formRef.current).entries(), ([key, value]) => [key, String(value)])));
    }
    setStep(target);
    formBodyRef.current?.scrollTo(0, 0);
  }

  async function submit() {
    if (submittingRef.current || result || !historyReady || !formRef.current) return;
    // Recheck every section before making a paid request, including edited steps.
    const controls = formRef.current.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea");
    for (const control of controls) {
      if (!control.checkValidity()) {
        const fieldset = control.closest<HTMLElement>("[data-step]");
        if (fieldset) {
          navigate(Number(fieldset.dataset.step));
          requestAnimationFrame(() => control.reportValidity());
        }
        return;
      }
    }
    setSubmitError(""); setCacheWarning("");
    const data = new FormData(formRef.current);
    setBrief(Object.fromEntries(Array.from(data.entries(), ([key, value]) => [key, String(value)])));
    let request: TripRequest;
    try { request = buildTripRequest(data); }
    catch (error) { setSubmitError(error instanceof Error ? error.message : "Check your trip details."); return; }
    const cached = session.find(request);
    if (cached) { restoreSearch(cached); return; }
    submittingRef.current = true;
    setIsSubmitting(true); setCacheHit(false); setActiveSearchId(null);
    try {
      const response = await search(request);
      setResult(response);
      try { setActiveSearchId(session.remember(request, { kind: "results", result: response }).id); }
      catch { setCacheWarning("These offers are available, but this search could not be saved in the session."); }
      formBodyRef.current?.scrollTo(0, 0);
    } catch (error) {
      if (error instanceof PlannerApiError) {
        const details = error.details;
        if ((EMPTY_SEARCH_CODES as readonly string[]).includes(details.code)) {
          setNoResults(details.message);
          try { setActiveSearchId(session.remember(request, { kind: "empty", code: details.code, message: details.message }).id); }
          catch { setCacheWarning("This search could not be saved in the session."); }
        } else setSubmitError([
          details.message || "The search could not be completed.",
          ...(details.issues ?? []).map((issue) => `${issue.location.filter((part) => part !== "body").join(" → ")}: ${issue.message}`),
          ...(details.location_options?.length ? [`Suggested locations: ${details.location_options.join(", ")}`] : []),
        ].join("\n"));
      } else {
        setSubmitError(error instanceof TypeError
          ? "Unable to reach the planner. Check that the backend is running and allows this frontend origin."
          : error instanceof Error ? error.message : "The search could not be completed.");
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const activeEntry = entries.find((entry) => entry.id === activeSearchId);
  const duration = [brief["time_pref.min_days"], brief["time_pref.max_days"]].filter(Boolean).join("–");
  const period = timeMode === "exact_dates"
    ? `${brief["time_pref.start_date"] || ""} → ${brief["time_pref.end_date"] || ""}`
    : [timeMode === "month" ? months[Number(brief["time_pref.month"]) - 1] : timeMode === "season" ? brief["time_pref.season"] : "Flexible period", duration && `${duration} days`].filter(Boolean).join(" · ");
  const extraVibe = Object.entries(brief).filter(([key, value]) => (key.startsWith("vibe.themes[") || key.startsWith("vibe.environments[")) && value.trim()).map(([, value]) => value).join(", ");
  const review = [
    ["Departure", [brief.origin, brief.origin_airport_code, `${brief.adults || 1} adult${brief.adults === "1" ? "" : "s"}`].filter(Boolean).join(" · ")],
    ["Destination", destinationMode === "open" ? "Open to discovery" : [brief["destination_pref.destination"], brief["destination_pref.airport_code"]].filter(Boolean).join(" · ")],
    ["When", period],
    ["Budget", brief.budget_eur ? `€${brief.budget_eur} · ${brief.budget_flexibility_pct}% flexibility` : "No budget specified"],
    ["Travel vibe", [brief["vibe.free_text"], extraVibe, brief["vibe.pace"]].filter(Boolean).join(" · ") || "Open to possibilities"],
  ];

  return (
    <main className={styles.planner}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>Aethr</Link>
        <div className={styles.headerActions}>
          <button ref={historyButtonRef} type="button" className={styles.historyButton} disabled={isSubmitting || !historyReady}
            aria-pressed={historyOpen} onClick={() => setHistoryOpen((open) => !open)}>Your searches <span>{entries.length}</span></button>
          <Link href="/" className={styles.homeLink}>Back to home <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <div className={styles.wizard} style={{ display: historyOpen || isSubmitting || result || noResults ? "none" : undefined }}>
      <nav className={styles.progress} aria-label="Trip planning steps">
        {steps.map((item, index) => (
          <button key={item.name} type="button" disabled={index > step || isSubmitting} aria-current={index === step ? "step" : undefined}
            className={`${styles.progressStep} ${index === step ? styles.activeStep : ""} ${index < step ? styles.completedStep : ""}`}
            onClick={() => navigate(index)}>
            <span className={styles.stepLine} />
            <span className={styles.stepLabel}><span>{String(index + 1).padStart(2, "0")}</span> {item.name}</span>
          </button>
        ))}
      </nav>

      <div className={styles.stage}>
        <section className={styles.intro}>
          <p className={styles.eyebrow}>Your next chapter / {String(step + 1).padStart(2, "0")}</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, y: reducedMotion ? 0 : 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reducedMotion ? 0 : -12 }} transition={{ duration: reducedMotion ? 0 : 0.22 }} onAnimationComplete={() => headingRef.current?.focus({ preventScroll: true })}>
              <h1 id="trip-step-title" ref={headingRef} tabIndex={-1} className={styles.title}>{current.title}</h1>
              <p className={styles.description}>{current.description}</p>
            </motion.div>
          </AnimatePresence>
          <div className={styles.orbit} aria-hidden="true"><span /><span /><span /><i /></div>
          <p className={styles.aside}>{current.aside}</p>
        </section>

        <form key={formRevision} ref={formRef} noValidate aria-labelledby="trip-step-title" className={styles.form} aria-busy={isSubmitting}
          onSubmit={(event) => { event.preventDefault(); if (step < steps.length - 1) navigate(step + 1); else void submit(); }}>
          <div className={styles.formHeader}><span>{current.name}</span><span>{String(step + 1).padStart(2, "0")} / 06</span></div>
          <div ref={formBodyRef} className={styles.formBody}>
        <motion.fieldset data-step="0" style={{ display: step === 0 ? undefined : "none" }} initial={false} animate={{ opacity: step === 0 ? 1 : 0, y: step === 0 ? 0 : 14 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className={styles.fields}>
          <legend className={styles.srOnly}>Travellers and departure</legend>
          <LocationInput name="origin" idName="origin_city_id" label="Departure city" loadLocations={locations} initialSelection={initialLocation("origin", "origin_city_id")} />
          <label className={styles.field}>
            Airport code (optional)
            <input className={inputClass} name="origin_airport_code" defaultValue={initialDraft.origin_airport_code ?? ""} type="text" pattern="[A-Z]{3}" maxLength={3} placeholder="FCO" title="Three uppercase letters, e.g. FCO" />
          </label>
          <AdultInput defaultValue={initialDraft.adults ?? "1"} />
        </motion.fieldset>

        <motion.fieldset data-step="1" style={{ display: step === 1 ? undefined : "none" }} initial={false} animate={{ opacity: step === 1 ? 1 : 0, y: step === 1 ? 0 : 14 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className={styles.fields}>
          <legend className={styles.srOnly}>Destination</legend>
          <FormSelect name="destination_pref.mode" label="Destination preference" value={destinationMode}
            onChange={(value) => setDestinationMode(value as DestinationMode)} options={[
              { value: "fixed", label: "I know where to go" }, { value: "open", label: "Suggest a destination" },
            ]} />
          {destinationMode === "fixed" && (
            <>
              <LocationInput name="destination_pref.destination" idName="destination_pref.city_id" label="Destination city" loadLocations={locations} initialSelection={initialLocation("destination_pref.destination", "destination_pref.city_id")} />
              <label className={styles.field}>
                Airport code (optional)
                <input className={inputClass} name="destination_pref.airport_code" defaultValue={initialDraft["destination_pref.airport_code"] ?? ""} type="text" pattern="[A-Z]{3}" maxLength={3} placeholder="LIS" title="Three uppercase letters, e.g. LIS" />
              </label>
            </>
          )}
        </motion.fieldset>

        <motion.fieldset data-step="2" style={{ display: step === 2 ? undefined : "none" }} initial={false} animate={{ opacity: step === 2 ? 1 : 0, y: step === 2 ? 0 : 14 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className={styles.fields}>
          <legend className={styles.srOnly}>Travel period</legend>
          <TimePreferenceFields mode={timeMode} onModeChange={setTimeMode} initialValues={initialDraft} />
        </motion.fieldset>

        <motion.fieldset data-step="3" style={{ display: step === 3 ? undefined : "none" }} initial={false} animate={{ opacity: step === 3 ? 1 : 0, y: step === 3 ? 0 : 14 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className={styles.fields}>
          <legend className={styles.srOnly}>Budget</legend>
          <p className={styles.note}>Total for flights and accommodation for all adults.</p>
          <label className={styles.field}>
            Budget in EUR (optional)
            <input className={inputClass} name="budget_eur" defaultValue={initialDraft.budget_eur ?? ""} type="number" min={1} step={1} />
          </label>
          <label className={styles.field}>
            Budget flexibility (%)
            <input className={inputClass} name="budget_flexibility_pct" type="number" required min={0} max={30} step={1} defaultValue={initialDraft.budget_flexibility_pct ?? 20} />
          </label>
          <p className={styles.note}>Use 0% for a strict budget. Default: 20%; maximum: 30%.</p>
        </motion.fieldset>

        <motion.fieldset data-step="4" style={{ display: step === 4 ? undefined : "none" }} initial={false} animate={{ opacity: step === 4 ? 1 : 0, y: step === 4 ? 0 : 14 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className={styles.vibeFields}>
          <legend className={styles.srOnly}>Travel vibe (optional)</legend>
          <label className={styles.field}>
            What kind of trip do you have in mind?
            <textarea className={inputClass} name="vibe.free_text" defaultValue={initialDraft["vibe.free_text"] ?? ""} rows={4} maxLength={2000} />
          </label>
          <button
            className={styles.moreButton}
            type="button"
            aria-expanded={showMore}
            aria-controls="additional-vibe-preferences"
            onClick={() => setShowMore((current) => !current)}
          >
            {showMore ? "Show less" : "Show more"}
          </button>
          <div id="additional-vibe-preferences" className={styles.moreFields} hidden={!showMore}>
            <PreferenceList name="vibe.themes" label="Themes" defaultItems={draftList(initialDraft, "vibe.themes")} />
            <PreferenceList name="vibe.environments" label="Environments" defaultItems={draftList(initialDraft, "vibe.environments")} />
          </div>
          <FormSelect name="vibe.pace" label="Pace" value={pace} onChange={setPace} options={[
            { value: "", label: "No preference" }, { value: "slow", label: "Slow" },
            { value: "balanced", label: "Balanced" }, { value: "intense", label: "Intense" },
          ]} />
        </motion.fieldset>

            {step === 5 && (
              <section className={styles.review} aria-label="Your trip summary">
                {review.map(([label, value], index) => (
                  <div key={label} className={styles.reviewRow}>
                    <div><p>{label}</p><p>{value}</p></div>
                    <button type="button" disabled={isSubmitting} onClick={() => navigate(index)} aria-label={`Edit ${label.toLowerCase()}`}>Edit ↗</button>
                  </div>
                ))}
                <p className={styles.note}>Ready when you are. Find up to three flight + stay combinations shaped around your brief.</p>
              </section>
            )}
          </div>
          {step === 5 && (
            <div className={styles.searchStatus}>
              {submitError && <p role="alert">{submitError}</p>}
            </div>
          )}
          <footer className={styles.formFooter}>
            <button type="button" className={styles.backButton} disabled={step === 0 || isSubmitting} onClick={() => navigate(step - 1)}>← Back</button>
            {step < 5 ? (
              <button type="submit" className={styles.continueButton}>{step === 4 ? "Review your trip" : "Continue"}<span aria-hidden="true">→</span></button>
            ) : (
              <button type="submit" className={styles.continueButton} disabled={isSubmitting || !historyReady}>
                {isSubmitting ? "Searching…" : "Find my trip"}<span aria-hidden="true">→</span>
              </button>
            )}
          </footer>
        </form>
      </div>
      </div>
      {isSubmitting && <PlannerSearch origin={brief.origin || "your departure city"} destination={destinationMode === "open" ? "Open to discovery" : brief["destination_pref.destination"] || "Your destination"} adults={Number(brief.adults || 1)} />}
      {!isSubmitting && (result || noResults) && <div className={styles.savedResults} style={{ display: historyOpen ? "none" : undefined }}>
        {activeEntry && <p className={styles.savedBanner}><span>{cacheHit ? "Opened from your searches" : "Saved in this tab"}</span><time dateTime={activeEntry.savedAt}>{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(activeEntry.savedAt))}</time></p>}
        {(cacheWarning || storageIssue) && <p className={styles.cacheWarning} role="status">{cacheWarning || storageIssue}</p>}
        {result && <PlannerResults key={activeSearchId ?? "live"} result={result} origin={brief.origin || "Your origin"} adults={Number(brief.adults || 1)} onEdit={editCurrentBrief} />}
        {noResults && <PlannerEmpty message={noResults} onEdit={editCurrentBrief} />}
      </div>}
      {historyOpen && <SearchHistory entries={entries} storageIssue={storageIssue} activeId={activeSearchId}
        onOpen={(entry) => restoreSearch(entry)} onEdit={(entry) => restoreSearch(entry, true)} onRemove={session.remove} onNew={newSearch}
        onClose={() => { setHistoryOpen(false); requestAnimationFrame(() => historyButtonRef.current?.focus()); }} />}
      <footer className={styles.bottomBar}><span></span><span>A small demo, a smaller budget. Free plans, a few limits, plenty of possibilities.</span></footer>
    </main>
  );
}
