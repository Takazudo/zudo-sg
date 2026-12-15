import styles from "./controls.module.css";

export function TextField({ label }: { label: string }) {
  return (
    <label data-ui="text-field" className={styles.field}>
      {label}
      <input type="email" name="email" autoComplete="email" />
    </label>
  );
}
