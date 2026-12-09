"use client";

import { useState } from "react";
import type { TimeMode } from "@/lib/planner-api";
import { addCalendarDays } from "@/lib/calendar";
import { FormDate } from "./form-date";
import { FormSelect } from "./form-select";
import styles from "./workspace-shell.module.css";

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const modes = [
  { value: "exact_dates", label: "Exact dates", description: "You know when you’d like to go." },
  { value: "month", label: "Month", description: "A month in mind, with room to explore." },
  { value: "season", label: "Season", description: "Choose the time of year that feels right." },
  { value: "flexible_window", label: "Flexible period", description: "Leave the timing open to possibility." },
];

export function TimePreferenceFields({ mode, onModeChange, initialValues = {} }: { mode: TimeMode; onModeChange: (mode: TimeMode) => void; initialValues?: Record<string, string> }) {
  const [startDate, setStartDate] = useState(initialValues["time_pref.start_date"] ?? "");
  const [endDate, setEndDate] = useState(initialValues["time_pref.end_date"] ?? "");
  const [month, setMonth] = useState(initialValues["time_pref.month"] ?? "");
  const [season, setSeason] = useState(initialValues["time_pref.season"] ?? "");
  const [minDays, setMinDays] = useState(initialValues["time_pref.min_days"] ?? "");
  const [maxDays, setMaxDays] = useState(initialValues["time_pref.max_days"] ?? "");

  return <>
    <FormSelect name="time_pref.mode" label="Date preference" value={mode} onChange={(value) => onModeChange(value as TimeMode)} options={modes} />
    {mode === "exact_dates" && <>
      <FormDate name="time_pref.start_date" label="Departure date" required value={startDate} onChange={setStartDate} />
      <FormDate name="time_pref.end_date" label="Return date" required value={endDate} onChange={setEndDate} min={addCalendarDays(startDate, 1) || undefined} />
    </>}
    {mode === "month" && <FormSelect name="time_pref.month" label="Departure month" required value={month} onChange={setMonth}
      placeholder="Choose a month" options={monthNames.map((label, index) => ({ value: String(index + 1), label }))} />}
    {mode === "season" && <FormSelect name="time_pref.season" label="Departure season" required value={season} onChange={setSeason}
      placeholder="Choose a season" options={[
        { value: "spring", label: "Spring", description: "March – May" }, { value: "summer", label: "Summer", description: "June – August" },
        { value: "autumn", label: "Autumn", description: "September – November" }, { value: "winter", label: "Winter", description: "December – February" },
      ]} />}
    {mode !== "exact_dates" && <>
      <label className={styles.field}>Minimum days (optional)<input className={styles.input} name="time_pref.min_days" type="number" min={1} step={1} value={minDays} onChange={(event) => setMinDays(event.target.value)} /></label>
      <label className={styles.field}>Maximum days (optional)<input className={styles.input} name="time_pref.max_days" type="number" min={minDays ? Number(minDays) : 1} step={1} value={maxDays} onChange={(event) => setMaxDays(event.target.value)} /></label>
      <p className={styles.note}>Month and season apply to departure only. Duration includes departure and return days.</p>
    </>}
  </>;
}
