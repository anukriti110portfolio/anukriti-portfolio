"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MODE_STORAGE_KEY, type Mode } from "@/lib/mode";
import styles from "./ModeToggle.module.css";

/*
  Sun / moon switch for light and dark mode.
  The page's mode is set before paint by the script in app/layout.tsx; which icon shows
  is decided by CSS from <html data-mode>, so there is no flash or hydration mismatch.
  Until the visitor clicks, the site follows their system setting (and keeps following it).
*/

function currentMode(): Mode {
  return document.documentElement.dataset.mode === "dark" ? "dark" : "light";
}

// Re-render whenever <html data-mode> changes, whoever changed it.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  return () => observer.disconnect();
}

export default function ModeToggle() {
  const mode = useSyncExternalStore<Mode | null>(subscribe, currentMode, () => null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function followSystem(event: MediaQueryListEvent) {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(MODE_STORAGE_KEY);
      } catch {
        /* storage unavailable */
      }
      if (saved === "light" || saved === "dark") return;
      document.documentElement.dataset.mode = event.matches ? "dark" : "light";
    }
    media.addEventListener("change", followSystem);
    return () => media.removeEventListener("change", followSystem);
  }, []);

  function toggle() {
    const next: Mode = currentMode() === "dark" ? "light" : "dark";
    document.documentElement.dataset.mode = next;
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      /* storage unavailable — mode still applies for this visit */
    }
  }

  const dark = mode === "dark";

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {/* sun: shown in light mode */}
      <svg className={styles.sun} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16.2,10.4 C19.6,10.2 22,12.8 21.8,16.1 C21.6,19.4 19,21.9 15.8,21.7 C12.6,21.5 10.2,18.9 10.4,15.7 C10.6,12.7 12.9,10.5 16.4,10.6" />
        <g className={styles.rays}>
          <path d="M16,3.2 L16.2,6.6" />
          <path d="M16.1,25.6 L15.9,28.8" />
          <path d="M3.4,16.2 L6.7,15.9" />
          <path d="M25.4,16 L28.7,16.2" />
          <path d="M6.9,6.8 L9.2,9.3" />
          <path d="M22.9,22.8 L25.2,25.1" />
          <path d="M25.3,6.9 L22.9,9.2" />
          <path d="M9.1,22.9 L6.8,25.3" />
        </g>
      </svg>

      {/* moon: shown in dark mode */}
      <svg className={styles.moon} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M19.6,5.2 C14,5.6 9.6,10.4 9.8,16.2 C10,22 14.8,26.6 20.6,26.4 C23,26.3 25.2,25.4 26.8,23.8 C21.4,23.9 17,19.6 16.8,14.3 C16.7,10.6 17.6,7.4 19.6,5.2 Z" />
        <path className={styles.star} d="M24.6,8.4 l.5,1.6 l1.6,.5 l-1.6,.5 l-.5,1.6 l-.5,-1.6 l-1.6,-.5 l1.6,-.5 Z" />
        <path className={styles.star} d="M27.4,14.8 l.3,1 l1,.3 l-1,.3 l-.3,1 l-.3,-1 l-1,-.3 l1,-.3 Z" />
      </svg>
    </button>
  );
}
