import styles from "./controls.module.css";

export function Button({ label, disabled }: { label: string; disabled: boolean }) {
  return (
    <button type="button" data-ui="button" disabled={disabled} className={styles.button}>
      {label}
    </button>
  );
}
