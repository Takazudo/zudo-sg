import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import styles from "./controls.module.css";

type Theme = "light" | "dark";
const ThemeContext = createContext<Theme>("light");

export function ThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function Badge({ label }: { label: string }) {
  const theme = useContext(ThemeContext);
  return (
    <span data-ui="badge" data-theme={theme} className={styles.badge}>
      {label}
    </span>
  );
}

const preference = "(prefers-color-scheme: dark)";

function subscribe(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const media = window.matchMedia(preference);
  media.addEventListener("change", update);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", update);
  };
}

function currentTheme(): Theme {
  const theme = document.documentElement.dataset.theme;
  if (theme === "light" || theme === "dark") return theme;
  return window.matchMedia(preference).matches ? "dark" : "light";
}

export function MemberBadge({ label }: { label: string }) {
  const theme = useSyncExternalStore(subscribe, currentTheme, (): Theme => "light");
  return (
    <ThemeProvider theme={theme}>
      <Badge label={label} />
    </ThemeProvider>
  );
}
