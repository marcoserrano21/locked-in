import { visibleTabs } from "./ui/Nav.js";

function hasMoneyTab(state) {
  return visibleTabs(state).some((t) => t.id === "miles");
}

/**
 * Canonical URL hash for an internal tab id.
 * Internal mapping:
 * - "today"     -> "#today"
 * - "freelance" -> "#train"
 * - "miles"     -> "#miles" (sample) or "#money" (user Full mode); fallback "#today" when hidden
 * - "proof"     -> "#proof"
 * - "profile"   -> "#profile"
 */
export function hashForTab(tabId, state, ui = {}) {
  if (tabId === "freelance") return ui.hustleView === "hustle" ? "#hustle" : "#train";
  if (tabId === "proof") return "#proof";
  if (tabId === "profile") return "#profile";
  if (tabId === "miles") {
    if (!hasMoneyTab(state)) return "#today";
    return state?.preset === "marco" ? "#miles" : "#money";
  }
  return "#today";
}

/**
 * Resolve a raw hash (with or without leading '#') into a safe route object.
 */
export function resolveHashRoute(rawHash, state) {
  const key = String(rawHash || "").replace(/^#/, "").trim().toLowerCase();
  if (!key || key === "today" || key === "share") {
    return { tab: "today", todayMode: "track", valid: true, canonicalHash: "#today" };
  }
  if (key === "train") {
    return { tab: "freelance", hustleView: "fitness", valid: true, canonicalHash: "#train" };
  }
  if (key === "fitness") {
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
    return { tab: "freelance", hustleView: "hustle", valid: true, canonicalHash: "#hustle" };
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
    if (hasMoneyTab(state)) {
      return {
        tab: "miles",
        valid: true,
        canonicalHash: state?.preset === "marco" ? "#miles" : "#money",
      };
    }
    return { tab: "today", todayMode: "track", valid: false, canonicalHash: "#today" };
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
