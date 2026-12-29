/** Beta guest slots: isolated localStorage per ?guest=beta-01…beta-10 */
import { completedSessions } from "./fitness.js";
import { countSealedDays, countDaysWithChecks, computeStreak, longestStreak } from "./streaks.js";

export const BETA_GUEST_IDS = Array.from({ length: 10 }, (_, i) => `beta-${String(i + 1).padStart(2, "0")}`);

const STORE_BASE = "marco-tracker-v4";
const THEME_BASE = "marco-theme";

const GUEST_ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export function sanitizeGuestId(raw) {
  const id = String(raw || "")
    .trim()
    .toLowerCase();
  return GUEST_ID_RE.test(id) ? id : null;
}

export function resolveGuestIdFromLocation(search = typeof window !== "undefined" ? window.location.search : "") {
  try {
    const params = new URLSearchParams(search);
    return sanitizeGuestId(params.get("guest"));
  } catch {
    return null;
  }
}

export function getActiveGuestId(search = typeof window !== "undefined" ? window.location.search : "") {
  return resolveGuestIdFromLocation(search);
}

/** Active guest for this page load (null = founder / default store). */
export const activeGuestId = resolveGuestIdFromLocation();

export function storeKeyForGuest(guestId = undefined) {
  const id = guestId === undefined ? resolveGuestIdFromLocation() : sanitizeGuestId(guestId);
  return id ? `${STORE_BASE}:guest:${id}` : STORE_BASE;
}

export function themeKeyForGuest(guestId = undefined) {
  const id = guestId === undefined ? resolveGuestIdFromLocation() : sanitizeGuestId(guestId);
  return id ? `${THEME_BASE}:guest:${id}` : THEME_BASE;
}

export function betaShareBaseUrl() {
  if (typeof window === "undefined") return "https://locked-in-marco.vercel.app";
  return `${window.location.origin}${window.location.pathname.replace(/\/$/, "") || ""}`;
}

export function betaGuestUrl(guestId, base = betaShareBaseUrl()) {
  const id = sanitizeGuestId(guestId);
  if (!id) return base;
  const root = base.endsWith("/") ? base.slice(0, -1) : base;
  return `${root}/?guest=${id}`;
}

export function listBetaGuestLinks(base = betaShareBaseUrl()) {
  return BETA_GUEST_IDS.map((id) => ({ id, url: betaGuestUrl(id, base) }));
}

/**
 * Lightweight local insights for the active guest (or default) track.
 * @param {object} state
 */
export function computeBetaInsights(state) {
  const fitnessLog = state?.fitnessLog || [];
  const completedWorkouts = completedSessions(fitnessLog).length;
  const sealedDays = countSealedDays(state);
  const daysWithChecks = countDaysWithChecks(state);
  const streak = computeStreak(state);
  const longest = longestStreak(state);
  return {
    guestId: getActiveGuestId(),
    completedWorkouts,
    sealedDays,
    daysWithChecks,
    streak,
    longestStreak: longest,
    displayName: state?.settings?.displayName || "Guest",
  };
}
