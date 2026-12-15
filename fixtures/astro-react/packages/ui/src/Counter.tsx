import { useState } from "react";
import styles from "./controls.module.css";

export function Counter({ label, initial }: { label: string; initial: number }) {
  const [clicks, setClicks] = useState(0);
  if (initial < 0) throw new Error("Invalid count");
  return (
    <button
      data-ui="counter"
      className={styles.button}
      type="button"
      onClick={() => setClicks((count) => count + 1)}
    >
      {label}: {initial + clicks}
    </button>
  );
}
