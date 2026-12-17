"use client";

import { useTheme as useNextTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function useTheme() {
  const { resolvedTheme, setTheme } = useNextTheme();
  // The theme controls use the same initial value on the server and client.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return [
    hydrated && resolvedTheme === "dark" ? "dark" : "light",
    setTheme,
  ] as const;
}
