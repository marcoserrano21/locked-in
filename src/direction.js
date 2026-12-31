/**
 * View-only redesign direction switcher (?dir=a|b|c).
 * NEVER persisted to localStorage, NEVER added to store state or backups.
 */

export const VALID_DIRECTIONS = ["a", "b", "c"];

export const DIRECTION_META = {
  a: { id: "a", short: "A", name: "Dawn Board", guestSlot: "proto-a" },
  b: { id: "b", short: "B", name: "Signal Panel", guestSlot: "proto-b" },
  c: { id: "c", short: "C", name: "Daylight Camp", guestSlot: "proto-c" },
};

const PROD_HOST = "locked-in-marco.vercel.app";

export function parseDirection(search = typeof window !== "undefined" ? window.location.search : "") {
  try {
    const raw = new URLSearchParams(search).get("dir");
    if (!raw) return null;
    const normalized = String(raw).trim().toLowerCase();
    return VALID_DIRECTIONS.includes(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function hasDirectionParam(search = typeof window !== "undefined" ? window.location.search : "") {
  try {
    return new URLSearchParams(search).has("dir");
  } catch {
    return false;
  }
}

/** Active direction resolved once at boot (null = current production UI). */
export const activeDirection = parseDirection();

export function initDirection(doc = typeof document !== "undefined" ? document : null, dir = activeDirection) {
  if (!doc?.documentElement) return dir;
  const ds = doc.documentElement.dataset;
  if (VALID_DIRECTIONS.includes(dir)) {
    ds.direction = dir;
    if (dir === "c") {
      // In-memory only so Direction C renders daylight-first until user toggles theme.
      ds.directionSurface = "daylight";
    } else {
      delete ds.directionSurface;
    }
  } else {
    delete ds.direction;
    delete ds.directionSurface;
  }
  return dir;
}

export function clearDirectionSurfaceOverride(doc = typeof document !== "undefined" ? document : null) {
  if (!doc?.documentElement?.dataset) return;
  delete doc.documentElement.dataset.directionSurface;
}

export function shouldAllowAnalyticsForLocation(loc = typeof window !== "undefined" ? window.location : null) {
  if (!loc) return false;
  const protocol = String(loc.protocol || "").toLowerCase();
  if (protocol !== "https:" && protocol !== "http:") return false;
  const host = String(loc.hostname || "").toLowerCase();
  if (!host) return false;
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    return false;
  }
  if (hasDirectionParam(loc.search || "")) return false;
  if (host.endsWith(".vercel.app") && host !== PROD_HOST) return false;
  if (host.includes("-git-") || host.includes("preview")) return false;
  if (host.endsWith(".netlify.app") || host.endsWith(".pages.dev")) return false;
  return true;
}

export function buildDirectionUrl(locationLike, targetDir, opts = {}) {
  const pathname = locationLike?.pathname || "/";
  const hash = locationLike?.hash || "";
  const params = new URLSearchParams(locationLike?.search || "");

  if (VALID_DIRECTIONS.includes(targetDir)) {
    params.set("dir", targetDir);
  } else {
    params.delete("dir");
  }

  if (Object.prototype.hasOwnProperty.call(opts, "guest")) {
    if (opts.guest) params.set("guest", opts.guest);
    else params.delete("guest");
  }

  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ""}${hash}`;
}

export function buildSwitcherLinks(
  locationLike = typeof window !== "undefined"
    ? window.location
    : { pathname: "/", search: "", hash: "" }
) {
  const sameData = VALID_DIRECTIONS.map((id) => ({
    ...DIRECTION_META[id],
    href: buildDirectionUrl(locationLike, id),
  }));
  const isolatedGuests = VALID_DIRECTIONS.map((id) => ({
    ...DIRECTION_META[id],
    href: buildDirectionUrl(locationLike, id, { guest: DIRECTION_META[id].guestSlot }),
  }));
  const legacyUrl = buildDirectionUrl(locationLike, null);
  return { sameData, isolatedGuests, legacyUrl };
}
