"use client";

import { useLayoutEffect } from "react";
import { applyTheme } from "@/lib/theme";

/** The theme is an attribute on <html>, so no React state is needed. */
function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // storage is blocked: the choice lasts until the page is reloaded
  }
}

export function ThemeToggle() {
  // On a 404 React builds <html> again in the browser and the attribute from the script is lost.
  useLayoutEffect(applyTheme, []);
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark"
      className="grid size-10 place-items-center rounded-full hover:bg-white/15"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
      </svg>
    </button>
  );
}
