"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { addCalendarDays, calendarDays, dateInBounds, dateKey, dateLabel, displayDate, parseDate, utcDate } from "@/lib/calendar";
import { FormPopover } from "./form-popover";
import styles from "./workspace-shell.module.css";
import calendarStyles from "./form-date.module.css";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
interface FormDateProps { name: string; label: string; value: string; onChange: (value: string) => void; min?: string; max?: string; required?: boolean }

export function FormDate({ name, label, value, onChange, min, max = "9999-12-31", required = false }: FormDateProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusGrid = useRef(false);
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [view, setView] = useState<"days" | "months" | "years">("days");
  const [page, setPage] = useState({ year: 2026, month: 0 });
  const [focused, setFocused] = useState("");
  const [yearStart, setYearStart] = useState(2021);
  const [today, setToday] = useState("");
  const days = calendarDays(page.year, page.month);
  const hasError = invalid && ((!value && required) || (!!value && !dateInBounds(value, min, max)));
  const minYear = parseDate(min || "")?.getUTCFullYear() ?? 1;
  const maxYear = parseDate(max)?.getUTCFullYear() ?? 9999;

  function close() { setOpen(false); triggerRef.current?.focus(); }
  function choose(date: string) {
    if (date && !dateInBounds(date, min, max)) return;
    onChange(date); setInvalid(false); close();
  }
  function show() {
    if (open) { close(); return; }
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const candidate = parseDate(value) ? value : localToday;
    const initial = min && candidate < min ? min : candidate > max ? max : candidate;
    const date = parseDate(initial) || utcDate(2026, 0, 1);
    setToday(localToday); setFocused(dateKey(date));
    setPage({ year: date.getUTCFullYear(), month: date.getUTCMonth() });
    setYearStart(Math.max(1, Math.min(9988, date.getUTCFullYear() - 5)));
    setView("days"); focusGrid.current = true; setOpen(true);
  }
  useLayoutEffect(() => {
    if (open && focusGrid.current) {
      dialogRef.current?.querySelector<HTMLButtonElement>('[data-focus="true"]')?.focus({ preventScroll: true });
      focusGrid.current = false;
    }
  }, [open, focused, page, view, yearStart]);

  function goTo(date: Date, takeFocus: boolean) {
    let next = dateKey(date);
    if (min && next < min) next = min;
    if (next > max) next = max;
    const bounded = parseDate(next);
    if (!bounded) return;
    focusGrid.current = takeFocus;
    setFocused(next); setPage({ year: bounded.getUTCFullYear(), month: bounded.getUTCMonth() });
  }
  function pageAvailable(direction: number) {
    if (view === "years") return direction < 0 ? yearStart > minYear : yearStart + 11 < maxYear;
    if (view === "months") return direction < 0 ? page.year > minYear : page.year < maxYear;
    const month = utcDate(page.year, page.month + direction, 1);
    const first = dateKey(month);
    const last = dateKey(utcDate(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
    return month.getUTCFullYear() >= 1 && month.getUTCFullYear() <= 9999 && (!min || last >= min) && first <= max;
  }
  function changePage(direction: number) {
    if (view === "years") setYearStart((year) => Math.max(1, Math.min(9988, year + direction * 12)));
    else if (view === "months") setPage((current) => ({ ...current, year: current.year + direction }));
    else {
      const next = utcDate(page.year, page.month + direction, 1);
      goTo(next, false);
    }
  }
  function dayKey(event: KeyboardEvent<HTMLButtonElement>, current: string) {
    let next = "";
    const date = parseDate(current);
    if (!date) return;
    const weekday = (date.getUTCDay() + 6) % 7;
    const shifts: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
    if (event.key in shifts) next = addCalendarDays(current, shifts[event.key]);
    if (event.key === "PageUp" || event.key === "PageDown") {
      const delta = (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1);
      const first = utcDate(page.year, page.month + delta, 1);
      next = dateKey(utcDate(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), utcDate(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate())));
    }
    if (next) { event.preventDefault(); const target = parseDate(next); if (target) goTo(target, true); }
  }
  const navigationUnit = view === "days" ? "month" : view === "months" ? "year" : "year range";

  return <div ref={fieldRef} className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <button id={id} ref={triggerRef} type="button" className={styles.controlTrigger} aria-haspopup="dialog" aria-expanded={open}
      aria-controls={open ? `${id}-calendar` : undefined} aria-label={`${label}: ${displayDate(value) || "Choose date"}`} data-invalid={hasError || undefined} aria-describedby={hasError ? `${id}-error` : undefined}
      onClick={show} onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); if (!open) show(); } }}>
      <span className={!value ? styles.controlPlaceholder : undefined}>{displayDate(value) || "Choose date"}</span>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M8 3v4m8-4v4M4 10h16" stroke="currentColor" strokeWidth="1.3" /></svg>
    </button>
    <input type="date" name={name} value={value} onChange={(event) => onChange(event.target.value)} min={min} max={max} required={required}
      className={styles.validationControl} tabIndex={-1} aria-hidden="true"
      onInvalid={(event) => { event.preventDefault(); setInvalid(true); triggerRef.current?.focus(); }} />
    {hasError && <span id={`${id}-error`} role="alert" className={styles.fieldError}>{!value ? "Choose a date to continue." : min && value < min ? `Choose ${displayDate(min)} or later.` : "Choose a valid date."}</span>}
    <FormPopover open={open} anchorRef={triggerRef} boundaryRef={fieldRef} onClose={() => setOpen(false)} width={330} maxHeight={440} minimumSpace={340}>
      <div ref={dialogRef} id={`${id}-calendar`} role="dialog" aria-label={`${label} calendar`} className={calendarStyles.calendar}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const targets = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([tabindex="-1"])'));
          if ((!event.shiftKey && event.target === targets.at(-1)) || (event.shiftKey && event.target === targets[0])) { event.preventDefault(); close(); }
        }}>
        <p className={calendarStyles.caption}>{label}</p>
        <div className={calendarStyles.navigation}>
          <button type="button" className={calendarStyles.navArrow} aria-label={`Previous ${navigationUnit}`} disabled={!pageAvailable(-1)} onClick={() => changePage(-1)}>←</button>
          <div className={calendarStyles.monthTitle}>
            {view !== "years" ? <><button type="button" aria-label="Choose month" onClick={() => { focusGrid.current = true; setView(view === "months" ? "days" : "months"); }}>{months[page.month]}</button><button type="button" aria-label="Choose year" onClick={() => { setYearStart(Math.max(1, Math.min(9988, page.year - 5))); focusGrid.current = true; setView("years"); }}>{page.year}</button></> : <span aria-live="polite">{yearStart} – {yearStart + 11}</span>}
          </div>
          <button type="button" className={calendarStyles.navArrow} aria-label={`Next ${navigationUnit}`} disabled={!pageAvailable(1)} onClick={() => changePage(1)}>→</button>
        </div>
        {view === "days" && <table className={calendarStyles.grid} role="grid" aria-label={`${months[page.month]} ${page.year}`}>
          <thead><tr>{weekdays.map((day) => <th key={day} scope="col" abbr={day}>{day.slice(0, 2)}</th>)}</tr></thead>
          <tbody>{Array.from({ length: 6 }, (_, week) => <tr key={week}>{days.slice(week * 7, week * 7 + 7).map((day) => <td key={day.value} aria-selected={value === day.value}>
            <button type="button" aria-label={dateLabel(day.value)} aria-current={day.value === today ? "date" : undefined}
              className={`${calendarStyles.day} ${!day.inMonth ? calendarStyles.otherMonth : ""}`} data-selected={day.value === value} data-focus={day.value === focused}
              tabIndex={day.value === focused ? 0 : -1} disabled={!dateInBounds(day.value, min, max)}
              onKeyDown={(event) => dayKey(event, day.value)} onClick={() => choose(day.value)}>{day.day}</button>
          </td>)}</tr>)}</tbody>
        </table>}
        {view === "months" && <div className={calendarStyles.choices} aria-label="Choose month">
          {months.map((month, index) => <button key={month} type="button" data-selected={index === page.month} data-focus={index === page.month}
            disabled={(!min ? false : dateKey(utcDate(page.year, index + 1, 0)) < min) || dateKey(utcDate(page.year, index, 1)) > max}
            onClick={() => { const day = utcDate(page.year, index, 1); goTo(day, true); setView("days"); }}>{month.slice(0, 3)}</button>)}
        </div>}
        {view === "years" && <div className={calendarStyles.choices} aria-label="Choose year">
          {Array.from({ length: 12 }, (_, index) => yearStart + index).map((year) => <button key={year} type="button" data-selected={year === page.year} data-focus={year === page.year}
            disabled={year < minYear || year > maxYear} onClick={() => { goTo(utcDate(year, page.month, 1), true); setView("months"); }}>{year}</button>)}
        </div>}
        <footer className={calendarStyles.footer}><button type="button" onClick={() => choose("")}>Clear</button><button type="button" disabled={!dateInBounds(today, min, max)} onClick={() => choose(today)}>Today <span aria-hidden="true">↗</span></button></footer>
      </div>
    </FormPopover>
  </div>;
}
