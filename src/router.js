import { surfaceModules } from "./modules.js";

/**
 * Canonical URL hash for an internal tab id.
 * Internal mapping:
 * - "today"     -> "#today"
 * - "freelance" -> "#train" (fallback "#today" when fitness hidden)
 * - "miles"     -> "#today" (gated off)
 * - "proof"     -> "#proof"
 * - "profile"   -> "#profile"
 */
export function hashForTab(tabId, state, _ui = {}) {
  if (tabId === "freelance") return surfaceModules(state).fitness ? "#train" : "#today";
  if (tabId === "proof") return "#proof";
  if (tabId === "profile") return "#profile";
  return "#today";
}

/**
 * Resolve a raw hash (with or without leading '#') into a safe route object.
 */
export function resolveHashRoute(rawHash, state) {
  const key = String(rawHash || "").replace(/^#/, "").trim().toLowerCase();
  const hasFitness = surfaceModules(state).fitness;
  if (!key || key === "today" || key === "share") {
    return { tab: "today", todayMode: "track", valid: true, canonicalHash: "#today" };
  }
  if (key === "train") {
    if (!hasFitness) {
      return { tab: "today", todayMode: "track", valid: true, redirected: true, canonicalHash: "#today" };
    }
    return { tab: "freelance", hustleView: "fitness", valid: true, canonicalHash: "#train" };
  }
  if (key === "fitness") {
    if (!hasFitness) {
      return { tab: "today", todayMode: "track", valid: true, redirected: true, canonicalHash: "#today" };
    }
    return {
      tab: "freelance",
      hustleView: "fitness",
      fitnessTab: "today",
      launchFitnessShortcut: true,
      valid: true,
      canonicalHash: "#train",
    };
  }
  if (key === "hustle") {
    if (hasFitness) {
      return { tab: "freelance", hustleView: "fitness", valid: true, redirected: true, canonicalHash: "#train" };
    }
    return { tab: "today", todayMode: "track", valid: true, redirected: true, canonicalHash: "#today" };
  }
  if (key === "proof") {
    return { tab: "proof", valid: true, canonicalHash: "#proof" };
  }
  if (key === "profile") {
    return { tab: "profile", valid: true, canonicalHash: "#profile" };
  }
  if (key === "privacy") {
    return { tab: "profile", openPrivacy: true, valid: true, canonicalHash: "#privacy" };
  }
  if (key === "money" || key === "miles") {
    return { tab: "today", todayMode: "track", valid: true, redirected: true, canonicalHash: "#today" };
  }
  return { tab: "today", todayMode: "track", valid: false, canonicalHash: "#today" };
}

/**
 * Build a relative URL preserving pathname and query string (e.g. ?guest=beta-01).
 */
export function buildHashUrl(locationLike, hash) {
  const pathname = locationLike?.pathname || "/";
  const search = locationLike?.search || "";
  const raw = String(hash || "#today").trim();
  const normalized = raw.startsWith("#") ? raw : `#${raw}`;
  return `${pathname}${search}${normalized}`;
}
