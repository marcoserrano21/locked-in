import { themeKeyForGuest } from "./beta.js";

const THEME_KEY = themeKeyForGuest();

export function getStoredTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "dark";
  } catch {
    return "dark";
  }
}

export function normalizeTextSize(value) {
  return ["default", "medium", "large"].includes(value) ? value : "default";
}

export function applyTextSize(size, opts = {}) {
  const next = normalizeTextSize(size);
  const current = document.documentElement.getAttribute("data-text-size") || "default";
  if (current === next && !opts.force) return next;
  document.documentElement.setAttribute("data-text-size", next);
  return next;
}

const THEME_BG = { dark: "#0B0E14", light: "#F3F1EB", high: "#000000" };

export function applyTheme(theme, opts = {}) {
  const next = ["dark", "light", "high"].includes(theme) ? theme : "dark";
  const root = document.documentElement;
  root.setAttribute("data-theme", next);
  // Keep the page canvas itself in-theme even if a stylesheet layer or a
  // stale cached sheet disagrees: inline background + color-scheme win.
  root.style.backgroundColor = THEME_BG[next];
  root.style.colorScheme = next === "light" ? "light" : "dark";
  if (document.body) {
    document.body.style.backgroundColor = THEME_BG[next];
  }
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore restricted storage */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      THEME_BG[next]
    );
  }
  return next;
}

export function cycleTheme(current) {
  const order = ["dark", "light", "high"];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}
