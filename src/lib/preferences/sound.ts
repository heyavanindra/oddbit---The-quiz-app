"use client";

import { useSyncExternalStore } from "react";

const SOUND_CHANGE = "oddbit:sound-change";
const STORAGE_KEY = "oddbit:sfx-enabled";

let sessionSound: boolean | undefined;

export function getSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  if (sessionSound !== undefined) return sessionSound;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
    sessionSound = undefined;
  } catch {
    sessionSound = enabled;
  }
  window.dispatchEvent(new Event(SOUND_CHANGE));
}

function subscribeToSound(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SOUND_CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SOUND_CHANGE, onChange);
  };
}

export function useSound() {
  const enabled = useSyncExternalStore(
    subscribeToSound,
    getSoundEnabled,
    () => true,
  );
  return [enabled, setSoundEnabled] as const;
}
