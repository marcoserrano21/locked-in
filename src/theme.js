import { themeKeyForGuest } from "./beta.js";

export function getStoredTheme(guestId) {
  try {
    return localStorage.getItem(themeKeyForGuest(guestId)) || "light";
  } catch {
    return "light";
  }
}

export function getExplicitStoredTheme(guestId) {
  try {
    const v = localStorage.getItem(themeKeyForGuest(guestId));
    return ["dark", "light", "high"].includes(v) ? v : null;
  } catch { return null; }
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

const THEME_BG = { dark: "#0C1712", light: "#F2ECE1", high: "#000000" };

export function applyTheme(theme, opts = {}) {
  const next = ["dark", "light", "high"].includes(theme) ? theme : "light";
  const root = document.documentElement;
  root.setAttribute("data-theme", next);
  // Keep the page canvas itself in-theme even if a stylesheet layer or a
  // stale cached sheet disagrees: inline background + color-scheme win.
  root.style.backgroundColor = THEME_BG[next];
  root.style.colorScheme = next === "light" ? "light" : "dark";
  if (document.body) {
    document.body.style.backgroundColor = THEME_BG[next];
  }
  if (!opts?.skipStorage) {
    try {
      localStorage.setItem(themeKeyForGuest(opts?.guestId), next);
    } catch {
      /* ignore restricted storage */
    }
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
