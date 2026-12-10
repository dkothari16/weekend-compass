import { useEffect, useLayoutEffect, useState } from "react";
import { Icon } from "./Icon";

const key = "weekend-compass.appearance";
type Theme = "light" | "dark";

export function ThemeSwitch() {
  const [choice, setChoice] = useState<Theme | null>(() => {
    try {
      const value = localStorage.getItem(key);
      return value === "dark" || value === "light" ? value : null;
    } catch {
      return null;
    }
  });
  const [systemDark, setSystemDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const theme = choice ?? (systemDark ? "dark" : "light");
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <button
      className="theme-switch"
      aria-label="Dark mode"
      aria-pressed={theme === "dark"}
      title="Toggle dark mode"
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        setChoice(next);
        try {
          localStorage.setItem(key, next);
        } catch {
          /* Session preference still applies. */
        }
      }}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}
