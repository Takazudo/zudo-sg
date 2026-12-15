import landscape from "./landscape.svg?url";
import styles from "./controls.module.css";

export function Card({ title, description }: { title: string; description: string }) {
  return (
    <article data-ui="card" className={styles.card}>
      <img src={landscape} alt="Mountain peaks in sunlight" width="320" height="128" />
      <h2>{title}</h2>
      <p>{description}</p>
    </article>
  );
}
