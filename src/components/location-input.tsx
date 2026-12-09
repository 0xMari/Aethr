"use client";

import { useEffect, useRef, useState } from "react";
import { FormPopover } from "./form-popover";
import { searchLocations, type LocationOption } from "@/lib/planner-api";
import styles from "./workspace-shell.module.css";

type LocationInputProps = {
  name: string;
  idName: string;
  label: string;
  loadLocations?: typeof searchLocations;
  initialSelection?: LocationOption;
};

export function LocationInput({ name, idName, label, loadLocations = searchLocations, initialSelection }: LocationInputProps) {
  const [query, setQuery] = useState(initialSelection?.name ?? "");
  const [selected, setSelected] = useState<LocationOption | null>(initialSelection ?? null);
  const [options, setOptions] = useState<LocationOption[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const version = useRef(0);
  const cache = useRef(new Map<string, LocationOption[]>());
  const listId = `${name.replaceAll(".", "-")}-locations`;
  const showOptions = open && options.length > 0;

  useEffect(() => {
    const value = query.trim();
    if (selected || value.length < 2) return;
    const controller = new AbortController();
    const revision = version.current;
    const timer = setTimeout(async () => {
      setMessage("Looking for cities…");
      try {
        const found = cache.current.get(value) ?? await loadLocations(value, controller.signal);
        if (controller.signal.aborted || revision !== version.current) return;
        cache.current.set(value, found);
        setOptions(found);
        setMessage(found.length ? "" : "No cities found. Try another name.");
      } catch (error) {
        if (controller.signal.aborted || revision !== version.current) return;
        setMessage(error instanceof Error && error.name !== "TypeError" ? error.message : "Unable to load cities. Check that the backend is running.");
      }
    }, 500);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, selected, loadLocations]);

  useEffect(() => {
    if (showOptions && active >= 0) optionRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, showOptions]);

  function choose(option: LocationOption) {
    version.current += 1;
    setQuery(option.name);
    setSelected(option);
    setOptions([]);
    setActive(-1);
    setOpen(false);
    setMessage("");
    inputRef.current?.setCustomValidity("");
    inputRef.current?.focus();
  }

  return (
    <div ref={fieldRef} className={styles.locationField} onBlur={(event) => {
      const target = event.relatedTarget as Node | null;
      if (!event.currentTarget.contains(target) && !popupRef.current?.contains(target)) setOpen(false);
    }}>
      <label className={styles.field}>
        {label}
        <input ref={inputRef} className={styles.input} name={name} value={query} required maxLength={120}
          autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showOptions}
          aria-controls={showOptions ? listId : undefined} aria-activedescendant={showOptions && active >= 0 ? `${listId}-${active}` : undefined}
          aria-describedby={`${listId}-status`} placeholder="Search for a city"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            version.current += 1;
            setQuery(event.target.value); setSelected(null); setOptions([]); setActive(-1); setOpen(true); setMessage("");
            event.target.setCustomValidity("Choose a city from the location suggestions.");
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { event.preventDefault(); setOpen(false); return; }
            if (!options.length) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => index < 0 ? (event.key === "ArrowDown" ? 0 : options.length - 1) : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
            }
            if (event.key === "Enter" && showOptions) {
              event.preventDefault();
              if (active >= 0) choose(options[active]);
            }
          }} />
      </label>
      <input type="hidden" name={idName} value={selected?.city_id ?? ""} />
      <p id={`${listId}-status`} className={styles.locationStatus} role="status">{message || (selected ? "City selected" : "Choose a city from the suggestions.")}</p>
      <FormPopover open={showOptions} anchorRef={inputRef} boundaryRef={fieldRef} panelRef={popupRef} onClose={() => setOpen(false)}>
          <div className={styles.suggestionHeader} aria-hidden="true"><span>Find your place</span><span>{String(options.length).padStart(2, "0")} matches</span></div>
          <div id={listId} role="listbox" aria-label={`${label} suggestions`} className={styles.locationOptions}>
            {options.map((option, index) => (
              <button key={option.city_id} ref={(element) => { optionRefs.current[index] = element; }}
                id={`${listId}-${index}`} type="button" role="option" tabIndex={-1} aria-selected={active === index}
                onPointerDown={(event) => event.preventDefault()} onClick={() => choose(option)}>
                <span className={styles.suggestionIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.suggestionText}><span>{option.name}</span>{option.description && <small>{option.description}</small>}</span>
                <span className={styles.suggestionArrow} aria-hidden="true">→</span>
              </button>
            ))}
          </div>
      </FormPopover>
    </div>
  );
}
