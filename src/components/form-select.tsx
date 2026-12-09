"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FormPopover } from "./form-popover";
import styles from "./workspace-shell.module.css";

export interface SelectChoice { value: string; label: string; description?: string }
interface FormSelectProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectChoice[];
  placeholder?: string;
  required?: boolean;
}

export function FormSelect({ name, label, value, onChange, options, placeholder = "Choose an option", required = false }: FormSelectProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const typeahead = useRef({ text: "", time: 0 });
  const selected = options.find((option) => option.value === value);

  function choose(index: number) {
    const choice = options[index];
    if (!choice) return;
    onChange(choice.value);
    setInvalid(false);
    setOpen(false);
    triggerRef.current?.focus();
  }
  function show(index = Math.max(0, options.findIndex((option) => option.value === value))) {
    setActive(index);
    setOpen(true);
  }
  useEffect(() => {
    if (open) optionRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  return <div ref={fieldRef} className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <button id={id} ref={triggerRef} type="button" className={styles.controlTrigger} role="combobox"
      aria-haspopup="listbox" aria-label={`${label}: ${selected?.label || placeholder}`} aria-expanded={open} aria-controls={open ? `${id}-options` : undefined}
      aria-activedescendant={open ? `${id}-option-${active}` : undefined} aria-invalid={invalid || undefined}
      aria-describedby={invalid ? `${id}-error` : undefined}
      onClick={() => open ? setOpen(false) : show()}
      onKeyDown={(event) => {
        if (["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault();
          if (!open) show();
          else setActive((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault(); show(event.key === "Home" ? 0 : options.length - 1);
        } else if ((event.key === "Enter" || event.key === " ") && open) {
          event.preventDefault(); choose(active);
        } else if (event.key === "Escape" || event.key === "Tab") {
          if (event.key === "Escape") event.preventDefault();
          setOpen(false);
        } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && event.key !== " ") {
          const now = Date.now();
          typeahead.current.text = (now - typeahead.current.time < 600 ? typeahead.current.text : "") + event.key.toLowerCase();
          typeahead.current.time = now;
          const match = options.findIndex((option) => option.label.toLowerCase().startsWith(typeahead.current.text));
          if (match >= 0) { event.preventDefault(); show(match); }
        }
      }}>
      <span className={!selected ? styles.controlPlaceholder : undefined}>{selected?.label || placeholder}</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.4" /></svg>
    </button>
    <select name={name} value={value} onChange={(event) => onChange(event.target.value)} required={required}
      className={styles.validationControl} tabIndex={-1} aria-hidden="true"
      onInvalid={(event) => { event.preventDefault(); setInvalid(true); triggerRef.current?.focus(); }}>
      {!options.some((option) => option.value === "") && <option value="" />}
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    {invalid && <span id={`${id}-error`} role="alert" className={styles.fieldError}>Choose an option to continue.</span>}
    <FormPopover open={open} anchorRef={triggerRef} boundaryRef={fieldRef} onClose={() => setOpen(false)} maxHeight={360}>
      <div className={styles.suggestionHeader} aria-hidden="true"><span>{label}</span><span>{String(options.length).padStart(2, "0")} options</span></div>
      <div id={`${id}-options`} role="listbox" aria-label={`${label} options`} className={styles.locationOptions}>
        {options.map((option, index) => <button key={option.value} id={`${id}-option-${index}`} role="option" type="button" tabIndex={-1}
          aria-selected={value === option.value} data-active={index === active} ref={(node) => { optionRefs.current[index] = node; }}
          onPointerDown={(event) => event.preventDefault()} onClick={() => choose(index)}>
          <span className={styles.suggestionIndex} aria-hidden="true">{value === option.value ? "✓" : String(index + 1).padStart(2, "0")}</span>
          <span className={styles.suggestionText}><span>{option.label}</span>{option.description && <small>{option.description}</small>}</span>
          <span className={styles.suggestionArrow} aria-hidden="true">→</span>
        </button>)}
      </div>
    </FormPopover>
  </div>;
}
