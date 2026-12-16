"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const THEME_KEY = "oddbit:theme";
const THEME_CHANGE = "oddbit:theme-change";
const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

function getBrowserTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Use the device preference when storage is unavailable.
  }
  return window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light";
}

function getServerTheme(): Theme {
  return "light";
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_MODE_QUERY);
  media.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE, onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE, onChange);
  };
}

export function useTheme() {
  const browserTheme = useSyncExternalStore(
    subscribe,
    getBrowserTheme,
    getServerTheme,
  );
  const [sessionTheme, setSessionTheme] = useState<Theme | null>(null);
  const theme = sessionTheme ?? browserTheme;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  function setTheme(next: Theme) {
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      setSessionTheme(next);
      return;
    }
    setSessionTheme(null);
    window.dispatchEvent(new Event(THEME_CHANGE));
  }

  return [theme, setTheme] as const;
}
