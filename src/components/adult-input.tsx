"use client";

import { useId, useState } from "react";
import styles from "./workspace-shell.module.css";

export function AdultInput({ defaultValue = "1" }: { defaultValue?: string }) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const count = Number(value);
  const valid = value !== "" && Number.isSafeInteger(count) && count >= 1;

  function adjust(change: number) {
    setValue(String(valid ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, count + change)) : 1));
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id}>Adults</label>
      <div className={styles.adultControl}>
        <input id={id} className={styles.adultValue} name="adults" type="number" inputMode="numeric"
          required min={1} max={Number.MAX_SAFE_INTEGER} step={1} value={value}
          onChange={(event) => setValue(event.target.value)} />
        <div className={styles.adultActions}>
          <button type="button" aria-label="Remove one adult" disabled={!valid || count <= 1} onClick={() => adjust(-1)}><span aria-hidden="true">−</span></button>
          <button type="button" aria-label="Add one adult" disabled={valid && count >= Number.MAX_SAFE_INTEGER} onClick={() => adjust(1)}><span aria-hidden="true">+</span></button>
        </div>
      </div>
    </div>
  );
}
