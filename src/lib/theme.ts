/** Puts the saved theme (or the one of the device) on <html>. Uses nothing from outside itself. */
export function applyTheme() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem("theme");
  } catch {
    // storage is blocked: use the device's theme
  }
  const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved ?? device;
}

/** The same function as text, for a script that runs before the first paint: no white flash. */
export const themeScript = `(${applyTheme.toString()})()`;
